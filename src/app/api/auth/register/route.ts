import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/crypto";
import { setSessionCookie } from "@/lib/auth";
import { seedUserWorkspace } from "@/lib/seed";
import { recordAuditEvent } from "@/lib/audit";
import { findOrCreateFallbackUser, getFallbackState } from "@/lib/demo-store";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  seedSandbox: z.boolean().optional().default(true),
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
          name: parsed.data.name.trim(),
          email,
          passwordHash: hashPassword(parsed.data.password),
          role: "OWNER",
        },
      });

      if (parsed.data.seedSandbox) {
        await seedUserWorkspace(user.id, user.email, false);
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
      });
    } catch {
      const state = getFallbackState();
      if (state.users.some((u) => u.email === email)) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }
      const fbUser = findOrCreateFallbackUser(email, parsed.data.name, parsed.data.password);
      await setSessionCookie(fbUser);
      return NextResponse.json({
        user: {
          id: fbUser.id,
          email: fbUser.email,
          name: fbUser.name,
          role: fbUser.role,
        },
        fallbackMode: true,
      });
    }
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
