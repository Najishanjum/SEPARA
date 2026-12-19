import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie } from "@/lib/auth";
import { recordAuditEvent } from "@/lib/audit";
import { isFirebaseAdminConfigured } from "@/lib/firebase/env";
import { syncFirebaseUserToApp } from "@/lib/firebase/sync";
import { applyReferralAttribution, ensureUserReferralCodeInDb } from "@/lib/referrals";

const firebaseAuthSchema = z.object({
  idToken: z.string().min(20),
  name: z.string().min(1).max(80).optional(),
  seedSandbox: z.boolean().optional().default(false),
  referralCode: z.string().max(32).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Firebase Admin SDK is not configured on the server." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const parsed = firebaseAuthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Firebase authentication payload." },
        { status: 400 }
      );
    }

    let verified;
    try {
      const { verifyFirebaseIdToken } = await import("@/lib/firebase/admin");
      verified = await verifyFirebaseIdToken(parsed.data.idToken, true);
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Invalid or expired Firebase ID token.",
        },
        { status: 401 }
      );
    }

    const synced = await syncFirebaseUserToApp({
      firebaseUid: verified.uid,
      email: verified.email,
      name: parsed.data.name || verified.name,
      seedSandbox: parsed.data.seedSandbox,
    });

    await ensureUserReferralCodeInDb(synced.user.id, synced.user.email).catch(() => null);

    if (synced.isNewUser && parsed.data.referralCode) {
      await applyReferralAttribution({
        newUserId: synced.user.id,
        newUserEmail: synced.user.email,
        referralCode: parsed.data.referralCode,
      }).catch(() => null);
    }

    if (!synced.fallbackMode) {
      await recordAuditEvent({
        userId: synced.user.id,
        eventType: "AUTH_EVENT",
        actorType: "HUMAN_OWNER",
        actorId: synced.user.email,
        summary: `Owner authenticated via Firebase (${verified.signInProvider || "password"}).`,
        metadata: {
          firebaseUid: verified.uid,
          signInProvider: verified.signInProvider || "unknown",
          isNewUser: synced.isNewUser,
        },
      }).catch(() => null);
    }

    await setSessionCookie({
      id: synced.user.id,
      email: synced.user.email,
      name: synced.user.name,
      role: synced.user.role,
      authProvider: "FIREBASE",
      firebaseUid: verified.uid,
      signInProvider: verified.signInProvider,
    });

    return NextResponse.json({
      user: {
        id: synced.user.id,
        email: synced.user.email,
        name: synced.user.name,
        role: synced.user.role,
      },
      authProvider: "FIREBASE",
      signInProvider: verified.signInProvider,
      isNewUser: synced.isNewUser,
      fallbackMode: synced.fallbackMode,
    });
  } catch (err) {
    console.error("Firebase auth route error:", err);
    return NextResponse.json(
      { error: "Firebase authentication failed." },
      { status: 500 }
    );
  }
}
