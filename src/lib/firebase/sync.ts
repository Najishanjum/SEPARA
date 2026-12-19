import { prisma } from "@/lib/prisma";
import { seedUserWorkspace } from "@/lib/seed";
import { findOrCreateFallbackUser } from "@/lib/demo-store";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export interface SyncedFirebaseUser {
  id: string;
  email: string;
  name: string;
  role: string;
  webauthnCredentialId: string | null;
  connectedWeb3Address: string | null;
  globalEmergencyLock: boolean;
  createdAt: Date;
}

/**
 * Maps a verified Firebase Auth user (uid + email) onto existing or newly created
 * PostgreSQL User records via Prisma without destructive schema migrations.
 */
export async function syncFirebaseUserToApp(params: {
  firebaseUid: string;
  email: string;
  name?: string;
  seedSandbox?: boolean;
}): Promise<{ user: SyncedFirebaseUser; isNewUser: boolean; fallbackMode: boolean }> {
  const email = params.email.toLowerCase().trim();
  const displayName = params.name?.trim() || email.split("@")[0];

  try {
    // Attempt optional lookup by firebaseUid if migration 002_firebase_auth.sql was applied
    let existing = await prisma.user.findUnique({ where: { email } });

    if (!existing) {
      try {
        const rows = await prisma.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM public."User" WHERE "firebaseUid" = ${params.firebaseUid} LIMIT 1
        `;
        if (rows[0]?.id) {
          existing = await prisma.user.findUnique({ where: { id: rows[0].id } });
        }
      } catch {
        // Optional firebaseUid column does not exist yet; email lookup remains authoritative
      }
    }

    let isNewUser = false;
    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            ...(params.name && (!existing.name || existing.name === email.split("@")[0])
              ? { name: displayName }
              : {}),
          },
        })
      : await (async () => {
          isNewUser = true;
          return prisma.user.create({
            data: {
              email,
              name: displayName,
              passwordHash: "FIREBASE_MANAGED",
              role: "OWNER",
            },
          });
        })();

    // Best-effort non-breaking update if optional firebaseUid column exists
    try {
      await prisma.$executeRaw`
        UPDATE public."User" SET "firebaseUid" = ${params.firebaseUid}
        WHERE "id" = ${user.id} AND ("firebaseUid" IS NULL OR "firebaseUid" = '')
      `;
    } catch {
      // Safe no-op when optional column hasn't been added
    }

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
        email: user.email,
        name: user.name,
        role: user.role,
        webauthnCredentialId: user.webauthnCredentialId,
        connectedWeb3Address: user.connectedWeb3Address,
        globalEmergencyLock: user.globalEmergencyLock,
        createdAt: user.createdAt,
      },
      isNewUser,
      fallbackMode: false,
    };
  } catch {
    // Fallback if Prisma DATABASE_URL is not configured yet (e.g. local without DB password)
    let fallbackId = `fb_${params.firebaseUid.slice(0, 18)}`;
    try {
      const sbAdmin = createSupabaseServiceClient();
      if (sbAdmin) {
        const existingSb = await sbAdmin
          .from("User")
          .select("id")
          .eq("email", email)
          .maybeSingle();

        if (existingSb.data?.id) {
          fallbackId = existingSb.data.id;
        } else {
          await sbAdmin.from("User").insert({
            id: fallbackId,
            email,
            name: displayName,
            passwordHash: "FIREBASE_MANAGED",
            role: "OWNER",
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } catch {
      // Ignore if Supabase service client unavailable
    }

    const fbUser = findOrCreateFallbackUser(email, displayName, undefined, fallbackId);
    return {
      user: {
        id: fbUser.id,
        email: fbUser.email,
        name: fbUser.name,
        role: fbUser.role,
        webauthnCredentialId: fbUser.webauthnCredentialId,
        connectedWeb3Address: fbUser.connectedWeb3Address,
        globalEmergencyLock: fbUser.globalEmergencyLock,
        createdAt: new Date(fbUser.createdAt),
      },
      isNewUser: false,
      fallbackMode: true,
    };
  }
}
