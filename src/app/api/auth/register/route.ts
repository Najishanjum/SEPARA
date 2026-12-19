import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/crypto";
import { setSessionCookie } from "@/lib/auth";
import { seedUserWorkspace } from "@/lib/seed";
import { recordAuditEvent } from "@/lib/audit";
import { findOrCreateFallbackUser, getFallbackState } from "@/lib/demo-store";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { syncSupabaseUserToApp } from "@/lib/supabase/sync";
import { applyReferralAttribution, ensureUserReferralCodeInDb } from "@/lib/referrals";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  seedSandbox: z.boolean().optional().default(false),
  referralCode: z.string().max(32).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const displayName = parsed.data.name.trim();

    // 1. Primary path when Supabase Auth is configured
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }

      const origin = req.nextUrl.origin;
      const { data, error } = await supabase.auth.signUp({
        email,
        password: parsed.data.password,
        options: {
          data: {
            name: displayName,
            role: "OWNER",
            seedSandbox: parsed.data.seedSandbox,
          },
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });

      if (error) {
        const status = error.message.toLowerCase().includes("already") ? 409 : 400;
        return NextResponse.json({ error: error.message }, { status });
      }

      if (!data.user) {
        return NextResponse.json(
          { error: "Supabase registration did not return a user record." },
          { status: 400 }
        );
      }

      // Supabase returns empty identities array if the email already exists with Confirm Email on
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in instead." },
          { status: 409 }
        );
      }

      // If Confirm Email is enabled in Supabase, session will be null until user clicks the link
      if (!data.session) {
        // Pre-create app User row in Postgres (best-effort) so profile exists on confirmation
        await syncSupabaseUserToApp({
          supabaseUserId: data.user.id,
          email,
          name: displayName,
          seedSandbox: parsed.data.seedSandbox,
        }).catch(() => null);

        return NextResponse.json({
          needsEmailVerification: true,
          email,
          authProvider: "SUPABASE",
          message:
            "Confirmation link sent. Check your email and click the verification link to access your SEPARA dashboard.",
        });
      }

      const synced = await syncSupabaseUserToApp({
        supabaseUserId: data.user.id,
        email,
        name: displayName,
        seedSandbox: parsed.data.seedSandbox,
      });

      await ensureUserReferralCodeInDb(synced.user.id, synced.user.email).catch(() => null);

      if (parsed.data.referralCode) {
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
          summary: `Owner registered via Supabase Auth (${synced.user.email}).`,
        }).catch(() => null);
      }

      await setSessionCookie(synced.user);

      return NextResponse.json({
        user: {
          id: synced.user.id,
          email: synced.user.email,
          name: synced.user.name,
          role: synced.user.role,
        },
        authProvider: "SUPABASE",
        needsEmailVerification: false,
        fallbackMode: synced.fallbackMode,
      });
    }

    // 2. Local / Database-only / Demo fallback path when Supabase env vars are not set yet
    try {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }

      const user = await prisma.user.create({
        data: {
          name: displayName,
          email,
          passwordHash: hashPassword(parsed.data.password),
          role: "OWNER",
        },
      });

      if (parsed.data.seedSandbox) {
        await seedUserWorkspace(user.id, user.email, false);
      }

      await ensureUserReferralCodeInDb(user.id, user.email).catch(() => null);

      if (parsed.data.referralCode) {
        await applyReferralAttribution({
          newUserId: user.id,
          newUserEmail: user.email,
          referralCode: parsed.data.referralCode,
        }).catch(() => null);
      }

      await recordAuditEvent({
        userId: user.id,
        eventType: "AUTH_EVENT",
        actorType: "HUMAN_OWNER",
        actorId: user.email,
        summary: `Owner account registered (${user.email}).`,
      });

      await setSessionCookie(user);

      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        authProvider: "LOCAL",
      });
    } catch {
      const state = getFallbackState();
      if (state.users.some((u) => u.email === email)) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }
      const fbUser = findOrCreateFallbackUser(email, displayName, parsed.data.password);
      if (parsed.data.referralCode) {
        await applyReferralAttribution({
          newUserId: fbUser.id,
          newUserEmail: fbUser.email,
          referralCode: parsed.data.referralCode,
        }).catch(() => null);
      }
      await setSessionCookie(fbUser);
      return NextResponse.json({
        user: {
          id: fbUser.id,
          email: fbUser.email,
          name: fbUser.name,
          role: fbUser.role,
        },
        authProvider: "LOCAL_FALLBACK",
        fallbackMode: true,
      });
    }
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
