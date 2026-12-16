import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/crypto";
import { setSessionCookie } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUserSeeded } from "@/lib/seed";
import { recordAuditEvent } from "@/lib/audit";
import { getFallbackState, verifyFallbackPassword } from "@/lib/demo-store";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { syncSupabaseUserToApp } from "@/lib/supabase/sync";

const loginSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(1).optional(),
  demo: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid login payload." }, { status: 400 });
    }

    if (parsed.data.demo) {
      try {
        const demoUser = await ensureDemoUserSeeded();
        await setSessionCookie(demoUser);
        await recordAuditEvent({
          userId: demoUser.id,
          eventType: "AUTH_EVENT",
          actorType: "HUMAN_OWNER",
          actorId: demoUser.email,
          summary: "Owner signed into SEPARA Demo Sandbox.",
        });
        return NextResponse.json({
          user: {
            id: demoUser.id,
            email: demoUser.email,
            name: demoUser.name,
            role: demoUser.role,
          },
          demoCredentials: {
            email: DEMO_EMAIL,
            password: DEMO_PASSWORD,
          },
        });
      } catch {
        const fbDemo = getFallbackState().users[0];
        await setSessionCookie(fbDemo);
        return NextResponse.json({
          user: {
            id: fbDemo.id,
            email: fbDemo.email,
            name: fbDemo.name,
            role: fbDemo.role,
          },
          demoCredentials: {
            email: DEMO_EMAIL,
            password: DEMO_PASSWORD,
          },
          fallbackMode: true,
        });
      }
    }

    const email = parsed.data.email?.toLowerCase().trim();
    const password = parsed.data.password;
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    // 1. Primary path when Supabase Auth is configured (for non-demo users)
    if (isSupabaseConfigured() && email !== DEMO_EMAIL) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        const message =
          error?.message || "Invalid email or password.";
        return NextResponse.json({ error: message }, { status: 401 });
      }

      const metaSeed =
        typeof data.user.user_metadata?.seedSandbox === "boolean"
          ? data.user.user_metadata.seedSandbox
          : true;

      const synced = await syncSupabaseUserToApp({
        supabaseUserId: data.user.id,
        email: data.user.email || email,
        name:
          typeof data.user.user_metadata?.name === "string"
            ? data.user.user_metadata.name
            : undefined,
        seedSandbox: metaSeed,
      });

      if (!synced.fallbackMode) {
        await recordAuditEvent({
          userId: synced.user.id,
          eventType: "AUTH_EVENT",
          actorType: "HUMAN_OWNER",
          actorId: synced.user.email,
          summary: "Owner authenticated via Supabase Auth.",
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
        fallbackMode: synced.fallbackMode,
      });
    }

    // 2. Local / Database-only / Demo login path
    try {
      if (email === DEMO_EMAIL) {
        await ensureDemoUserSeeded();
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.passwordHash === "SUPABASE_MANAGED" || !verifyPassword(password, user.passwordHash)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      await setSessionCookie(user);
      await recordAuditEvent({
        userId: user.id,
        eventType: "AUTH_EVENT",
        actorType: "HUMAN_OWNER",
        actorId: user.email,
        summary: "Owner authenticated via password.",
      });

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
      const fbUser = getFallbackState().users.find((u) => u.email === email);
      if (!fbUser || !verifyFallbackPassword(fbUser, password)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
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
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
