import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  isFirebaseAdminConfigured,
  isFirebaseClientEnvConfigured,
} from "@/lib/firebase/env";
import { getUserReferralProfile } from "@/lib/referrals";
import { DEMO_EMAIL } from "@/lib/seed";

export async function GET() {
  try {
    const user = await getSessionUser();
    const supabaseConfigured = isSupabaseConfigured();
    const firebaseClientConfigured = isFirebaseClientEnvConfigured();
    const firebaseConfigured = firebaseClientConfigured && isFirebaseAdminConfigured();

    const authProvider = !user
      ? null
      : user.email === DEMO_EMAIL
      ? "DEMO"
      : user.authProvider
      ? user.authProvider
      : firebaseConfigured
      ? "FIREBASE"
      : supabaseConfigured
      ? "SUPABASE"
      : "LOCAL";

    const referral = user
      ? await getUserReferralProfile(user.id, user.email).catch(() => null)
      : null;

    return NextResponse.json({
      user,
      referral,
      supabaseConfigured,
      firebaseConfigured,
      firebaseClientConfigured,
      authProvider,
      signInProvider: user?.signInProvider ?? null,
    });
  } catch (err) {
    console.error("Auth me route error:", err);
    return NextResponse.json(
      {
        user: null,
        supabaseConfigured: isSupabaseConfigured(),
        firebaseConfigured: false,
        firebaseClientConfigured: isFirebaseClientEnvConfigured(),
        authProvider: null,
        signInProvider: null,
        error: "Failed to inspect session.",
      },
      { status: 500 }
    );
  }
}

const patchMeSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  connectedWeb3Address: z.string().nullable().optional(),
  webauthnCredentialId: z.string().nullable().optional(),
  webauthnPublicKey: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const body = await req.json();
  const parsed = patchMeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile update." }, { status: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.connectedWeb3Address !== undefined
          ? { connectedWeb3Address: parsed.data.connectedWeb3Address }
          : {}),
        ...(parsed.data.webauthnCredentialId !== undefined
          ? { webauthnCredentialId: parsed.data.webauthnCredentialId }
          : {}),
        ...(parsed.data.webauthnPublicKey !== undefined
          ? { webauthnPublicKey: parsed.data.webauthnPublicKey }
          : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        webauthnCredentialId: true,
        connectedWeb3Address: true,
        globalEmergencyLock: true,
      },
    });

    await recordAuditEvent({
      userId: auth.user.id,
      eventType: "AUTH_EVENT",
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      summary: parsed.data.webauthnCredentialId
        ? "Registered WebAuthn / Passkey credential for owner approval channel."
        : parsed.data.connectedWeb3Address !== undefined
        ? `Updated connected Web3 address to ${parsed.data.connectedWeb3Address ?? "disconnected"}.`
        : "Updated owner profile settings.",
    });

    return NextResponse.json({ user: updated });
  } catch {
    const fbUser = getFallbackState().users.find((u) => u.id === auth.user!.id);
    if (fbUser) {
      if (parsed.data.name) fbUser.name = parsed.data.name.trim();
      if (parsed.data.connectedWeb3Address !== undefined) {
        fbUser.connectedWeb3Address = parsed.data.connectedWeb3Address;
      }
      if (parsed.data.webauthnCredentialId !== undefined) {
        fbUser.webauthnCredentialId = parsed.data.webauthnCredentialId;
      }
    }
    return NextResponse.json({ user: auth.user });
  }
}
