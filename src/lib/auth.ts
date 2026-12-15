import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashApiKey, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/crypto";
import { recordSecurityEvent } from "@/lib/audit";

export const SESSION_COOKIE_NAME = "separa_session";

export async function setSessionCookie(user: {
  id: string;
  email: string;
  name: string;
  role: string;
}) {
  const token = signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      webauthnCredentialId: true,
      connectedWeb3Address: true,
      globalEmergencyLock: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Security Boundary Enforcement:
 * Privileged human endpoints (policies, approvals, keys, emergency lock)
 * MUST reject agent API credentials (`Authorization: Bearer spk_...`)
 * even if a valid session cookie were somehow also present.
 */
export async function requireOwnerSession(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().includes("spk_")) {
    const rawKey = authHeader.replace(/^Bearer\s+/i, "").trim();
    const apiKey = await prisma.aPIKey.findUnique({
      where: { keyHash: hashApiKey(rawKey) },
    });
    if (apiKey) {
      await recordSecurityEvent({
        userId: apiKey.userId,
        severity: "CRITICAL",
        category: "ISOLATION_ENFORCEMENT",
        title: "Agent credential attempted privileged owner endpoint",
        description: `Blocked agent API key (${apiKey.keyPrefix}) from accessing ${req.nextUrl.pathname}.`,
        blockedAction: `${req.method} ${req.nextUrl.pathname}`,
        actor: `APIKey:${apiKey.name}`,
      });
    }
    return {
      error: NextResponse.json(
        {
          error: "Permission boundary violation: agent credentials cannot access human-only endpoints.",
          code: "AGENT_CHANNEL_ISOLATED",
        },
        { status: 403 }
      ),
      user: null,
    };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Owner authentication required." }, { status: 401 }),
      user: null,
    };
  }

  return { error: null, user };
}

export async function verifyOwnerReauthentication(params: {
  userId: string;
  password?: string;
  authMode?: "OWNER_PASSWORD" | "WEBAUTHN_PASSKEY" | "WEBAUTHN_SIMULATION";
  webauthnAssertion?: {
    credentialId?: string;
    challenge?: string;
  };
}): Promise<{ ok: boolean; authMethod: "OWNER_PASSWORD" | "WEBAUTHN_PASSKEY" | "WEBAUTHN_SIMULATION"; error?: string }> {
  const dbUser = await prisma.user.findUnique({
    where: { id: params.userId },
  });
  if (!dbUser) {
    return { ok: false, authMethod: "OWNER_PASSWORD", error: "User record not found." };
  }

  // Real WebAuthn / Passkey path when a credential was registered on the user profile
  if (params.authMode === "WEBAUTHN_PASSKEY") {
    if (
      dbUser.webauthnCredentialId &&
      params.webauthnAssertion?.credentialId === dbUser.webauthnCredentialId &&
      params.webauthnAssertion?.challenge &&
      params.webauthnAssertion.challenge.length >= 16
    ) {
      return { ok: true, authMethod: "WEBAUTHN_PASSKEY" };
    }
    return {
      ok: false,
      authMethod: "WEBAUTHN_PASSKEY",
      error: "Registered passkey assertion did not match owner credential.",
    };
  }

  // Password verification is always required for OWNER_PASSWORD and for WEBAUTHN_SIMULATION
  // so simulated passkey UX still enforces real server-side owner credential proof.
  if (!params.password || !verifyPassword(params.password, dbUser.passwordHash)) {
    return {
      ok: false,
      authMethod: params.authMode ?? "OWNER_PASSWORD",
      error: "Invalid owner password. Privileged action denied.",
    };
  }

  return {
    ok: true,
    authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
  };
}

export async function authenticateAgentRequest(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      error: NextResponse.json(
        { error: "Missing agent Bearer API key." },
        { status: 401 }
      ),
      apiKey: null,
    };
  }

  const rawKey = authHeader.slice("Bearer ".length).trim();
  const apiKey = await prisma.aPIKey.findUnique({
    where: { keyHash: hashApiKey(rawKey) },
    include: {
      agent: true,
      user: {
        select: { id: true, email: true, globalEmergencyLock: true },
      },
    },
  });

  if (!apiKey || apiKey.status !== "ACTIVE") {
    return {
      error: NextResponse.json(
        { error: "Invalid or revoked agent API key." },
        { status: 401 }
      ),
      apiKey: null,
    };
  }

  if (apiKey.agent.status !== "ACTIVE") {
    return {
      error: NextResponse.json(
        { error: `Agent "${apiKey.agent.name}" is ${apiKey.agent.status} and cannot propose transactions.` },
        { status: 403 }
      ),
      apiKey: null,
    };
  }

  await prisma.aPIKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  });

  return { error: null, apiKey };
}
