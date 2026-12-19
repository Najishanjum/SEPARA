import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashApiKey, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/crypto";
import { recordSecurityEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { syncSupabaseUserToApp } from "@/lib/supabase/sync";
import { verifyFirebasePasswordWithIdentityToolkit } from "@/lib/firebase/env";

export const SESSION_COOKIE_NAME = "separa_session";

export async function setSessionCookie(user: {
  id: string;
  email: string;
  name: string;
  role: string;
  authProvider?: "FIREBASE" | "SUPABASE" | "LOCAL" | "DEMO";
  firebaseUid?: string;
  signInProvider?: string;
}) {
  const token = signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    ...(user.authProvider ? { authProvider: user.authProvider } : {}),
    ...(user.firebaseUid ? { firebaseUid: user.firebaseUid } : {}),
    ...(user.signInProvider ? { signInProvider: user.signInProvider } : {}),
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

  if (payload) {
    try {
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
      if (user) {
        return {
          ...user,
          authProvider: payload.authProvider,
          firebaseUid: payload.firebaseUid,
          signInProvider: payload.signInProvider,
        };
      }
    } catch {
      // Fallback when database is not provisioned (e.g. Vercel preview without Postgres)
    }

    const fbState = getFallbackState();
    const fbUser = fbState.users.find((u) => u.id === payload.userId || u.email === payload.email);
    return {
      id: fbUser?.id ?? payload.userId,
      email: payload.email,
      name: fbUser?.name ?? payload.name,
      role: payload.role,
      webauthnCredentialId: fbUser?.webauthnCredentialId ?? null,
      connectedWeb3Address: fbUser?.connectedWeb3Address ?? null,
      globalEmergencyLock: fbUser?.globalEmergencyLock ?? false,
      createdAt: fbUser?.createdAt ? new Date(fbUser.createdAt) : new Date(),
      authProvider: payload.authProvider,
      firebaseUid: payload.firebaseUid,
      signInProvider: payload.signInProvider,
    };
  }

  // Resolve Supabase Auth SSR session if present (e.g. after email confirmation callback)
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (data.user?.email) {
          const synced = await syncSupabaseUserToApp({
            supabaseUserId: data.user.id,
            email: data.user.email,
            name: typeof data.user.user_metadata?.name === "string" ? data.user.user_metadata.name : undefined,
            seedSandbox: data.user.user_metadata?.seedSandbox !== false,
          });
          return synced.user;
        }
      }
    } catch {
      // Ignore Supabase lookup failure if cookies/session unavailable
    }
  }

  return null;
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
    try {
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
    } catch {
      // ignore if fallback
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
  userEmail?: string;
  password?: string;
  authMode?:
    | "OWNER_PASSWORD"
    | "WEBAUTHN_PASSKEY"
    | "WEBAUTHN_SIMULATION"
    | "FIREBASE_REAUTH";
  firebaseIdToken?: string;
  webauthnAssertion?: {
    credentialId?: string;
    challenge?: string;
  };
}): Promise<{
  ok: boolean;
  authMethod:
    | "OWNER_PASSWORD"
    | "WEBAUTHN_PASSKEY"
    | "WEBAUTHN_SIMULATION"
    | "FIREBASE_REAUTH";
  error?: string;
}> {
  let targetEmail: string | undefined = params.userEmail;

  if (params.authMode === "FIREBASE_REAUTH") {
    if (!params.firebaseIdToken) {
      return {
        ok: false,
        authMethod: "FIREBASE_REAUTH",
        error: "Fresh Firebase verification token is required.",
      };
    }
    try {
      const { verifyFirebaseIdToken } = await import("@/lib/firebase/admin");
      const verified = await verifyFirebaseIdToken(params.firebaseIdToken, true);
      if (targetEmail && verified.email !== targetEmail.toLowerCase().trim()) {
        return {
          ok: false,
          authMethod: "FIREBASE_REAUTH",
          error: "Authenticated Firebase account does not match current SEPARA owner.",
        };
      }
      return { ok: true, authMethod: "FIREBASE_REAUTH" };
    } catch (err) {
      return {
        ok: false,
        authMethod: "FIREBASE_REAUTH",
        error: err instanceof Error ? err.message : "Firebase re-authentication failed.",
      };
    }
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: params.userId },
    });
    if (dbUser) {
      targetEmail = dbUser.email;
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

      if (
        params.password &&
        dbUser.passwordHash !== "SUPABASE_MANAGED" &&
        dbUser.passwordHash !== "FIREBASE_MANAGED" &&
        verifyPassword(params.password, dbUser.passwordHash)
      ) {
        return {
          ok: true,
          authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
        };
      }

      if (params.password && dbUser.email !== "demo@separa.security") {
        const firebaseValid = await verifyFirebasePasswordWithIdentityToolkit(
          dbUser.email,
          params.password
        );
        if (firebaseValid) {
          return {
            ok: true,
            authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
          };
        }

        if (isSupabaseConfigured()) {
          const supabase = await createSupabaseServerClient();
          if (supabase) {
            const { data, error } = await supabase.auth.signInWithPassword({
              email: dbUser.email,
              password: params.password,
            });
            if (!error && data.user) {
              return {
                ok: true,
                authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
              };
            }
          }
        }
      }

      return {
        ok: false,
        authMethod: params.authMode ?? "OWNER_PASSWORD",
        error: "Invalid owner password. Privileged action denied.",
      };
    }
  } catch {
    // Fallback mode on Vercel without Postgres
  }

  const fbUser = getFallbackState().users.find((u) => u.id === params.userId);
  targetEmail = targetEmail ?? fbUser?.email;
  const isDemoAccount = !targetEmail || targetEmail === "demo@separa.security";
  const validDemoPass = isDemoAccount && params.password === "SeparaDemo2026!";
  const validUserPass =
    fbUser &&
    params.password &&
    fbUser.passwordHash !== "SUPABASE_MANAGED" &&
    fbUser.passwordHash !== "FIREBASE_MANAGED" &&
    verifyPassword(params.password, fbUser.passwordHash);

  if (validDemoPass || validUserPass) {
    return {
      ok: true,
      authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
    };
  }

  if (params.password && targetEmail && targetEmail !== "demo@separa.security") {
    const firebaseValid = await verifyFirebasePasswordWithIdentityToolkit(
      targetEmail,
      params.password
    );
    if (firebaseValid) {
      return {
        ok: true,
        authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
      };
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: targetEmail,
            password: params.password,
          });
          if (!error && data.user) {
            return {
              ok: true,
              authMethod: params.authMode === "WEBAUTHN_SIMULATION" ? "WEBAUTHN_SIMULATION" : "OWNER_PASSWORD",
            };
          }
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    ok: false,
    authMethod: params.authMode ?? "OWNER_PASSWORD",
    error: "Invalid owner password. Privileged action denied.",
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
  const keyHash = hashApiKey(rawKey);
  try {
    const apiKey = await prisma.aPIKey.findUnique({
      where: { keyHash },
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
  } catch {
    const state = getFallbackState();
    const fbKey = state.apiKeys.find((k) => k.keyHash === keyHash && k.status === "ACTIVE");
    if (!fbKey) {
      return {
        error: NextResponse.json({ error: "Invalid or revoked agent API key." }, { status: 401 }),
        apiKey: null,
      };
    }
    const agent = state.agents.find((a) => a.id === fbKey.agentId);
    return {
      error: null,
      apiKey: {
        ...fbKey,
        userId: fbKey.userId || "demo_owner_separa",
        agent: agent || { id: fbKey.agentId, name: fbKey.agentName, status: "ACTIVE" },
      },
    };
  }
}
