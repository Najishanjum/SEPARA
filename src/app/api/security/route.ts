import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession, verifyOwnerReauthentication } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const [wallets, events, user] = await Promise.all([
      prisma.agentWallet.findMany({
        where: { userId: auth.user.id },
        include: { policy: true, agent: true },
      }),
      prisma.securityEvent.findMany({
        where: { userId: auth.user.id },
        include: { wallet: true },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.user.findUnique({
        where: { id: auth.user.id },
        select: { globalEmergencyLock: true, webauthnCredentialId: true, connectedWeb3Address: true },
      }),
    ]);

    return NextResponse.json({
      globalEmergencyLock: user?.globalEmergencyLock ?? false,
      hasPasskeyRegistered: Boolean(user?.webauthnCredentialId),
      connectedWeb3Address: user?.connectedWeb3Address ?? null,
      wallets,
      events,
    });
  } catch {
    const state = getFallbackState();
    const fbUser = state.users.find((u) => u.id === auth.user!.id);
    return NextResponse.json({
      globalEmergencyLock: fbUser?.globalEmergencyLock ?? false,
      hasPasskeyRegistered: Boolean(fbUser?.webauthnCredentialId),
      connectedWeb3Address: fbUser?.connectedWeb3Address ?? null,
      wallets: state.wallets.filter((w) => w.userId === auth.user!.id),
      events: state.securityEvents.filter((s) => s.userId === auth.user!.id),
    });
  }
}

const lockSchema = z.object({
  locked: z.boolean(),
  walletId: z.string().optional(),
  password: z.string().optional(),
  firebaseIdToken: z.string().optional(),
  authMode: z
    .enum(["OWNER_PASSWORD", "WEBAUTHN_PASSKEY", "WEBAUTHN_SIMULATION", "FIREBASE_REAUTH"])
    .optional(),
  webauthnAssertion: z
    .object({
      credentialId: z.string().optional(),
      challenge: z.string().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const body = await req.json();
  const parsed = lockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid emergency lock request." }, { status: 400 });
  }

  const reauth = await verifyOwnerReauthentication({
    userId: auth.user.id,
    userEmail: auth.user.email,
    password: parsed.data.password,
    authMode: parsed.data.authMode,
    firebaseIdToken: parsed.data.firebaseIdToken,
    webauthnAssertion: parsed.data.webauthnAssertion,
  });

  if (!reauth.ok) {
    return NextResponse.json({ error: reauth.error }, { status: 401 });
  }

  try {
    if (parsed.data.walletId) {
      const wallet = await prisma.agentWallet.findFirst({
        where: { id: parsed.data.walletId, userId: auth.user.id },
        include: { policy: true },
      });
      if (!wallet || !wallet.policy) {
        return NextResponse.json({ error: "Wallet not found." }, { status: 404 });
      }
      await prisma.walletPolicy.update({
        where: { id: wallet.policy.id },
        data: { emergencyLock: parsed.data.locked },
      });
    } else {
      await prisma.user.update({
        where: { id: auth.user.id },
        data: { globalEmergencyLock: parsed.data.locked },
      });
      await prisma.walletPolicy.updateMany({
        where: { wallet: { userId: auth.user.id } },
        data: { emergencyLock: parsed.data.locked },
      });
    }

    await recordSecurityEvent({
      userId: auth.user.id,
      walletId: parsed.data.walletId ?? null,
      severity: parsed.data.locked ? "CRITICAL" : "INFO",
      category: "EMERGENCY_LOCK",
      title: parsed.data.locked
        ? "Emergency Spending Lock Activated"
        : "Emergency Spending Lock Restored",
      description: parsed.data.locked
        ? "Owner triggered Emergency Lock: new agent proposals and signer operations are halted."
        : `Owner verified via ${reauth.authMethod} and restored autonomous spending operations.`,
      blockedAction: parsed.data.locked ? "All agent spending & signing" : null,
      actor: auth.user.email,
      resolved: !parsed.data.locked,
    });

    await recordAuditEvent({
      userId: auth.user.id,
      walletId: parsed.data.walletId ?? null,
      eventType: parsed.data.locked ? "EMERGENCY_LOCK" : "EMERGENCY_UNLOCK",
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      summary: parsed.data.locked
        ? "Global Emergency Lock enabled by owner."
        : `Emergency Lock cleared by owner (${reauth.authMethod}).`,
    });
  } catch {
    const state = getFallbackState();
    for (const u of state.users) {
      if (u.id === auth.user!.id) u.globalEmergencyLock = parsed.data.locked;
    }
    for (const w of state.wallets) {
      if (w.userId === auth.user!.id && w.policy) {
        w.policy.emergencyLock = parsed.data.locked;
      }
    }
  }

  return NextResponse.json({ locked: parsed.data.locked });
}
