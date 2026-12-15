import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/crypto";
import { setSessionCookie } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUserSeeded } from "@/lib/seed";
import { recordAuditEvent } from "@/lib/audit";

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
          hint: "Demo owner password is pre-configured for policy/approval verification.",
          password: DEMO_PASSWORD,
        },
      });
    }

    const email = parsed.data.email?.toLowerCase().trim();
    const password = parsed.data.password;
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    if (email === DEMO_EMAIL) {
      await ensureDemoUserSeeded();
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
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
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
