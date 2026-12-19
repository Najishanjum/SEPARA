import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateApiKey } from "@/lib/crypto";
import { recordAuditEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const [keys, agents] = await Promise.all([
      prisma.aPIKey.findMany({
        where: { userId: auth.user.id },
        include: { agent: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.agent.findMany({
        where: { userId: auth.user.id },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const safeKeys = keys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      scope: k.scope,
      status: k.status,
      agentId: k.agentId,
      agentName: k.agent.name,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
      revokedAt: k.revokedAt,
    }));

    return NextResponse.json({ keys: safeKeys, agents });
  } catch {
    const state = getFallbackState();
    return NextResponse.json({
      keys: state.apiKeys
        .filter((k) => k.userId === auth.user!.id)
        .map((k) => ({
          id: k.id,
          name: k.name,
          keyPrefix: k.keyPrefix,
          scope: k.scope,
          status: k.status,
          agentId: k.agentId,
          agentName: k.agentName,
          lastUsedAt: k.lastUsedAt,
          createdAt: k.createdAt,
        })),
      agents: state.agents.filter((a) => a.userId === auth.user!.id),
    });
  }
}

const createKeySchema = z.object({
  name: z.string().min(2).max(64),
  agentId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const body = await req.json();
  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid API key request." }, { status: 400 });
  }

  const { rawKey, keyPrefix, keyHash } = generateApiKey();

  try {
    const agent = await prisma.agent.findFirst({
      where: { id: parsed.data.agentId, userId: auth.user.id },
    });
    if (!agent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    const created = await prisma.aPIKey.create({
      data: {
        userId: auth.user.id,
        agentId: agent.id,
        name: parsed.data.name.trim(),
        keyPrefix,
        keyHash,
        scope: "PROPOSE_ONLY",
        status: "ACTIVE",
      },
    });

    await recordAuditEvent({
      userId: auth.user.id,
      eventType: "API_KEY_CREATED",
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      summary: `Issued PROPOSE_ONLY agent API key "${created.name}" (${created.keyPrefix}) for ${agent.name}.`,
    });

    return NextResponse.json({
      key: {
        id: created.id,
        name: created.name,
        keyPrefix: created.keyPrefix,
        scope: created.scope,
        status: created.status,
        agentName: agent.name,
        createdAt: created.createdAt,
      },
      rawKey,
    });
  } catch {
    const state = getFallbackState();
    const agent = state.agents.find(
      (a) => a.id === parsed.data.agentId && a.userId === auth.user!.id
    );
    if (!agent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }
    const created = {
      id: `key_${Date.now()}`,
      userId: auth.user.id,
      name: parsed.data.name.trim(),
      keyPrefix,
      keyHash,
      scope: "PROPOSE_ONLY",
      status: "ACTIVE",
      agentId: agent.id,
      agentName: agent.name,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
    };
    state.apiKeys.unshift(created);
    return NextResponse.json({ key: created, rawKey });
  }
}
