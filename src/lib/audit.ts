import { prisma } from "@/lib/prisma";
import { computeAuditIntegrityHash } from "@/lib/crypto";

export async function recordAuditEvent(input: {
  userId: string;
  walletId?: string | null;
  proposalId?: string | null;
  requestId?: string | null;
  eventType: string;
  actorType: "AI_AGENT" | "HUMAN_OWNER" | "POLICY_ENGINE" | "SECURE_SIGNER" | "SYSTEM";
  actorId: string;
  humanIntent?: string | null;
  agentRequest?: Record<string, unknown> | null;
  policyVersion?: number | null;
  policyDecision?: string | null;
  humanDecision?: string | null;
  signerResult?: string | null;
  txHash?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
}) {
  const lastEvent = await prisma.auditEvent.findFirst({
    where: { userId: input.userId },
    orderBy: { createdAt: "desc" },
    select: { integrityHash: true },
  });

  const prevHash = lastEvent?.integrityHash ?? "0x0000000000000000000000000000000000000000000000000000000000000000";
  const payloadStr = JSON.stringify({
    eventType: input.eventType,
    actorType: input.actorType,
    actorId: input.actorId,
    requestId: input.requestId ?? null,
    summary: input.summary,
    policyVersion: input.policyVersion ?? null,
    policyDecision: input.policyDecision ?? null,
    humanDecision: input.humanDecision ?? null,
    txHash: input.txHash ?? null,
    ts: Date.now(),
  });

  const integrityHash = computeAuditIntegrityHash(prevHash, payloadStr);

  return prisma.auditEvent.create({
    data: {
      userId: input.userId,
      walletId: input.walletId ?? null,
      proposalId: input.proposalId ?? null,
      requestId: input.requestId ?? null,
      eventType: input.eventType,
      actorType: input.actorType,
      actorId: input.actorId,
      humanIntent: input.humanIntent ?? null,
      agentRequestJson: input.agentRequest ? JSON.stringify(input.agentRequest) : null,
      policyVersion: input.policyVersion ?? null,
      policyDecision: input.policyDecision ?? null,
      humanDecision: input.humanDecision ?? null,
      signerResult: input.signerResult ?? null,
      txHash: input.txHash ?? null,
      summary: input.summary,
      metadataJson: input.metadata ? JSON.stringify(input.metadata) : null,
      integrityHash,
    },
  });
}

export async function recordSecurityEvent(input: {
  userId: string;
  walletId?: string | null;
  severity: "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  category: string;
  title: string;
  description: string;
  blockedAction?: string | null;
  actor: string;
  resolved?: boolean;
}) {
  return prisma.securityEvent.create({
    data: {
      userId: input.userId,
      walletId: input.walletId ?? null,
      severity: input.severity,
      category: input.category,
      title: input.title,
      description: input.description,
      blockedAction: input.blockedAction ?? null,
      actor: input.actor,
      resolved: input.resolved ?? false,
    },
  });
}
