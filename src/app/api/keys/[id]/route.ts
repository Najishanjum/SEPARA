import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { id } = await context.params;
  const key = await prisma.aPIKey.findFirst({
    where: { id, userId: auth.user.id },
    include: { agent: true },
  });

  if (!key) {
    return NextResponse.json({ error: "API key not found." }, { status: 404 });
  }

  const updated = await prisma.aPIKey.update({
    where: { id: key.id },
    data: { status: "REVOKED", revokedAt: new Date() },
  });

  await recordSecurityEvent({
    userId: auth.user.id,
    severity: "MEDIUM",
    category: "KEY_REVOCATION",
    title: `Revoked Agent API Key "${key.name}"`,
    description: `Key ${key.keyPrefix} for ${key.agent.name} has been permanently revoked.`,
    blockedAction: "Future proposals with this key",
    actor: auth.user.email,
    resolved: true,
  });

  await recordAuditEvent({
    userId: auth.user.id,
    eventType: "API_KEY_REVOKED",
    actorType: "HUMAN_OWNER",
    actorId: auth.user.email,
    summary: `Revoked agent API key "${key.name}" (${key.keyPrefix}).`,
  });

  return NextResponse.json({ key: { id: updated.id, status: updated.status } });
}
