import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession, verifyOwnerReauthentication } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";

const patchWalletSchema = z.object({
  action: z.enum(["PAUSE", "RESUME", "REVOKE", "UPDATE_SETTINGS"]),
  name: z.string().min(2).max(80).optional(),
  description: z.string().min(4).max(240).optional(),
  network: z.enum(["Base", "Base Sepolia"]).optional(),
  password: z.string().optional(),
  authMode: z.enum(["OWNER_PASSWORD", "WEBAUTHN_PASSKEY", "WEBAUTHN_SIMULATION"]).optional(),
  webauthnAssertion: z
    .object({
      credentialId: z.string().optional(),
      challenge: z.string().optional(),
    })
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = patchWalletSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid wallet update payload." }, { status: 400 });
  }

  try {
    const wallet = await prisma.agentWallet.findFirst({
      where: { id, userId: auth.user.id },
      include: { agent: true },
    });
    if (!wallet) {
      return NextResponse.json({ error: "Agent wallet not found." }, { status: 404 });
    }

    if (wallet.status === "REVOKED" && parsed.data.action !== "UPDATE_SETTINGS") {
      return NextResponse.json(
        { error: "Revoked wallets are permanently disabled and cannot be resumed." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "REVOKE" || parsed.data.action === "RESUME") {
      const reauth = await verifyOwnerReauthentication({
        userId: auth.user.id,
        password: parsed.data.password,
        authMode: parsed.data.authMode,
        webauthnAssertion: parsed.data.webauthnAssertion,
      });
      if (!reauth.ok) {
        return NextResponse.json({ error: reauth.error }, { status: 401 });
      }
    }

    let nextStatus = wallet.status;
    let nextAgentStatus = wallet.agent.status;
    let eventType = "WALLET_UPDATED";

    if (parsed.data.action === "PAUSE") {
      nextStatus = "PAUSED";
      eventType = "WALLET_PAUSED";
    } else if (parsed.data.action === "RESUME") {
      nextStatus = "ACTIVE";
      nextAgentStatus = "ACTIVE";
      eventType = "WALLET_RESUMED";
    } else if (parsed.data.action === "REVOKE") {
      nextStatus = "REVOKED";
      nextAgentStatus = "REVOKED";
      eventType = "WALLET_REVOKED";
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (nextAgentStatus !== wallet.agent.status) {
        await tx.agent.update({
          where: { id: wallet.agentId },
          data: { status: nextAgentStatus },
        });
      }

      const w = await tx.agentWallet.update({
        where: { id: wallet.id },
        data: {
          status: nextStatus,
          ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
          ...(parsed.data.description ? { description: parsed.data.description.trim() } : {}),
          ...(parsed.data.network
            ? {
                network: parsed.data.network,
                chainId: parsed.data.network === "Base" ? 8453 : 84532,
              }
            : {}),
        },
        include: { agent: true, policy: true },
      });

      if (parsed.data.action === "REVOKE") {
        await tx.paymentProposal.updateMany({
          where: { walletId: wallet.id, status: "PENDING_APPROVAL" },
          data: {
            status: "REJECTED",
            reason: "Cancelled automatically: Agent Wallet permissions revoked by owner.",
          },
        });
      }

      return w;
    });

    if (parsed.data.action === "REVOKE") {
      await recordSecurityEvent({
        userId: auth.user.id,
        walletId: wallet.id,
        severity: "HIGH",
        category: "KEY_REVOCATION",
        title: `Revoked Agent Wallet "${wallet.name}"`,
        description: `All autonomous proposals and pending transactions for ${wallet.agent.name} have been permanently halted.`,
        blockedAction: "Future agent execution",
        actor: auth.user.email,
        resolved: true,
      });
    }

    await recordAuditEvent({
      userId: auth.user.id,
      walletId: wallet.id,
      eventType,
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      summary: `Owner performed ${parsed.data.action} on wallet "${updated.name}" (status: ${updated.status}).`,
    });

    return NextResponse.json({ wallet: updated });
  } catch {
    const state = getFallbackState();
    const wallet = state.wallets.find((w) => w.id === id);
    if (!wallet) return NextResponse.json({ error: "Wallet not found." }, { status: 404 });
    if (parsed.data.action === "REVOKE" || parsed.data.action === "RESUME") {
      const reauth = await verifyOwnerReauthentication({
        userId: auth.user.id,
        password: parsed.data.password,
        authMode: parsed.data.authMode,
      });
      if (!reauth.ok) return NextResponse.json({ error: reauth.error }, { status: 401 });
    }
    if (parsed.data.action === "PAUSE") wallet.status = "PAUSED";
    if (parsed.data.action === "RESUME") wallet.status = "ACTIVE";
    if (parsed.data.action === "REVOKE") wallet.status = "REVOKED";
    if (parsed.data.name) wallet.name = parsed.data.name.trim();
    if (parsed.data.description) wallet.description = parsed.data.description.trim();
    return NextResponse.json({ wallet });
  }
}
