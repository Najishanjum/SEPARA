import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/crypto";
import { seedUserWorkspace } from "@/lib/seed";
import { findOrCreateFallbackUser } from "@/lib/demo-store";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export interface SyncedAppUser {
  id: string;
  supabaseUserId?: string | null;
  email: string;
  name: string;
  role: string;
  webauthnCredentialId: string | null;
  connectedWeb3Address: string | null;
  globalEmergencyLock: boolean;
  createdAt: Date;
  authProvider?: "FIREBASE" | "SUPABASE" | "LOCAL" | "DEMO";
  firebaseUid?: string;
  signInProvider?: string;
}

/**
 * Links an authenticated Supabase Auth user (auth.users) to a SEPARA database
 * User row (public."User") and optionally seeds starter sandbox wallets/policies.
 */
export async function syncSupabaseUserToApp(params: {
  supabaseUserId: string;
  email: string;
  name?: string;
  passwordForLocalHash?: string;
  seedSandbox?: boolean;
}): Promise<{ user: SyncedAppUser; fallbackMode: boolean }> {
  const email = params.email.toLowerCase().trim();
  const displayName = params.name?.trim() || email.split("@")[0];

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ supabaseUserId: params.supabaseUserId }, { email }],
      },
    });

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            supabaseUserId: params.supabaseUserId,
            ...(params.name ? { name: displayName } : {}),
            ...(params.passwordForLocalHash
              ? { passwordHash: hashPassword(params.passwordForLocalHash) }
              : {}),
          },
        })
      : await prisma.user.create({
          data: {
            id: params.supabaseUserId,
            supabaseUserId: params.supabaseUserId,
            email,
            name: displayName,
            passwordHash: params.passwordForLocalHash
              ? hashPassword(params.passwordForLocalHash)
              : "SUPABASE_MANAGED",
            role: "OWNER",
          },
        });

    if (params.seedSandbox === true) {
      const walletCount = await prisma.agentWallet.count({
        where: { userId: user.id },
      });
      if (walletCount === 0) {
        await seedUserWorkspace(user.id, user.email, false);
      }
    }

    return {
      user: {
        id: user.id,
        supabaseUserId: user.supabaseUserId,
        email: user.email,
        name: user.name,
        role: user.role,
        webauthnCredentialId: user.webauthnCredentialId,
        connectedWeb3Address: user.connectedWeb3Address,
        globalEmergencyLock: user.globalEmergencyLock,
        createdAt: user.createdAt,
      },
      fallbackMode: false,
    };
  } catch {
    // If Prisma DATABASE_URL isn't set yet, still sync public."User" via Supabase Service Role HTTPS
    try {
      const sbAdmin = createSupabaseServiceClient();
      if (sbAdmin) {
        await sbAdmin.from("User").upsert(
          {
            id: params.supabaseUserId,
            supabaseUserId: params.supabaseUserId,
            email,
            name: displayName,
            passwordHash: "SUPABASE_MANAGED",
            role: "OWNER",
            updatedAt: new Date().toISOString(),
          },
          { onConflict: "email" }
        );
      }
    } catch {
      // Ignore if service role key missing or table not created
    }

    const fbUser = findOrCreateFallbackUser(
      email,
      displayName,
      params.passwordForLocalHash,
      params.supabaseUserId
    );
    return {
      user: {
        id: fbUser.id,
        supabaseUserId: params.supabaseUserId,
        email: fbUser.email,
        name: fbUser.name,
        role: fbUser.role,
        webauthnCredentialId: fbUser.webauthnCredentialId,
        connectedWeb3Address: fbUser.connectedWeb3Address,
        globalEmergencyLock: fbUser.globalEmergencyLock,
        createdAt: new Date(fbUser.createdAt),
      },
      fallbackMode: true,
    };
  }
}
