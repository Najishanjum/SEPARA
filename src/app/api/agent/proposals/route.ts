import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAgentRequest, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  computeAuditIntegrityHash,
  computeCalldataHash,
  computeDeterministicTxHash,
  computeProposalPayloadHash,
  DEMO_TOKEN_PRICES_USD,
} from "@/lib/crypto";
import { evaluatePaymentProposal, safeJsonArray } from "@/lib/policy-engine";
import { executeAuthorizedProposal } from "@/lib/signer";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";

const proposalSchema = z.object({
  walletId: z.string().min(1).optional(),
  amount: z.string().regex(/^\d+(\.\d{1,8})?$/, "Amount must be a positive decimal string."),
  token: z.enum(["USDC", "ETH"]),
  recipient: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Recipient must be a valid EVM address."),
  purpose: z.string().min(3).max(240),
  humanIntent: z.string().max(240).optional(),
  contractAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal("")),
  nonce: z.number().int().nonnegative(),
  expiresInMinutes: z.number().int().min(1).max(1440).optional().default(60),
});

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    let userId: string;
    let agentId: string | null = null;
    let actorLabel = "AgentRuntime";

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const agentAuth = await authenticateAgentRequest(req);
      if (agentAuth.error || !agentAuth.apiKey) return agentAuth.error!;
      userId = agentAuth.apiKey.userId;
      agentId = agentAuth.apiKey.agentId;
      actorLabel = agentAuth.apiKey.agent.name;
    } else {
      const owner = await getSessionUser();
      if (!owner) {
        return NextResponse.json(
          { error: "Agent API key (Bearer spk_...) or active sandbox session required." },
          { status: 401 }
        );
      }
      userId = owner.id;
    }

    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Malformed payment proposal." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const requestId = `req_${crypto.randomBytes(8).toString("hex")}`;
    const expiresAt = new Date(Date.now() + input.expiresInMinutes * 60 * 1000);

    try {
      const wallet = await prisma.agentWallet.findFirst({
        where: {
          userId,
          ...(input.walletId ? { id: input.walletId } : {}),
          ...(agentId ? { agentId } : {}),
        },
        include: { agent: true, policy: true },
      });

      if (!wallet || !wallet.policy) {
        return NextResponse.json(
          { error: "Target agent wallet not found or unauthorized for this agent credential." },
          { status: 404 }
        );
      }

      const duplicateNonce = await prisma.paymentProposal.findUnique({
        where: {
          walletId_nonce: {
            walletId: wallet.id,
            nonce: input.nonce,
          },
        },
      });
      if (duplicateNonce) {
        await recordSecurityEvent({
          userId,
          walletId: wallet.id,
          severity: "HIGH",
          category: "REPLAY_BLOCKED",
          title: `Blocked duplicate nonce #${input.nonce}`,
          description: `Agent ${wallet.agent.name} attempted to reuse nonce ${input.nonce} on ${wallet.name}.`,
          blockedAction: `PROPOSE nonce=${input.nonce}`,
          actor: wallet.agent.name,
        });
        return NextResponse.json(
          {
            error: `Nonce ${input.nonce} already used for wallet ${wallet.name}. Replay rejected.`,
            code: "DUPLICATE_NONCE",
          },
          { status: 409 }
        );
      }

      const calldataHash = computeCalldataHash(
        `${wallet.address}:${input.token}:${input.recipient}:${input.amount}:${input.nonce}:${input.contractAddress || "direct"}`
      );

      const evaluation = await evaluatePaymentProposal({
        walletId: wallet.id,
        amount: input.amount,
        token: input.token,
        recipient: input.recipient,
        contractAddress: input.contractAddress || null,
      });

      const payloadHash = computeProposalPayloadHash({
        requestId,
        amount: input.amount,
        token: input.token,
        recipient: input.recipient,
        chainId: wallet.chainId,
        calldataHash,
        nonce: input.nonce,
        policyVersion: evaluation.policyVersion,
        expiresAtIso: expiresAt.toISOString(),
      });

      const initialStatus =
        evaluation.decision === "REJECTED"
          ? "REJECTED"
          : evaluation.decision === "AUTO_APPROVED"
          ? "APPROVED"
          : "PENDING_APPROVAL";

      const proposal = await prisma.paymentProposal.create({
        data: {
          walletId: wallet.id,
          agentId: wallet.agentId,
          userId,
          requestId,
          nonce: input.nonce,
          amount: input.amount,
          amountUsd: evaluation.amountUsd,
          token: input.token,
          recipient: input.recipient,
          contractAddress: input.contractAddress || null,
          calldataHash,
          purpose: input.purpose,
          humanIntent: input.humanIntent || null,
          network: wallet.network,
          chainId: wallet.chainId,
          policyVersion: evaluation.policyVersion,
          policyDecision: evaluation.decision,
          policyChecksJson: JSON.stringify(evaluation.checks),
          reason: evaluation.reason,
          status: initialStatus,
          payloadHash,
          expiresAt,
        },
      });

      await recordAuditEvent({
        userId,
        walletId: wallet.id,
        proposalId: proposal.id,
        requestId,
        eventType: "PROPOSAL_SUBMITTED",
        actorType: "AI_AGENT",
        actorId: actorLabel === "AgentRuntime" ? wallet.agent.name : actorLabel,
        humanIntent: input.humanIntent || null,
        agentRequest: {
          amount: input.amount,
          token: input.token,
          recipient: input.recipient,
          purpose: input.purpose,
          nonce: input.nonce,
        },
        policyVersion: evaluation.policyVersion,
        policyDecision: evaluation.decision,
        summary: `${wallet.agent.name} proposed ${input.amount} ${input.token} to ${input.recipient.slice(0, 10)}... -> ${evaluation.decision}`,
      });

      if (evaluation.decision === "REJECTED") {
        await recordSecurityEvent({
          userId,
          walletId: wallet.id,
          severity: "MEDIUM",
          category: "POLICY_VIOLATION",
          title: `Policy engine rejected ${input.amount} ${input.token} proposal`,
          description: evaluation.reason,
          blockedAction: `PROPOSE ${input.amount} ${input.token} -> ${input.recipient}`,
          actor: wallet.agent.name,
          resolved: true,
        });
      }

      let txReference: string | null = null;
      let finalStatus = initialStatus;

      if (evaluation.decision === "AUTO_APPROVED") {
        const exec = await executeAuthorizedProposal(proposal.id);
        if (exec.ok && exec.txHash) {
          txReference = exec.txHash;
          finalStatus = "EXECUTED";
        } else {
          finalStatus = "FAILED";
        }
      }

      return NextResponse.json({
        requestId: proposal.requestId,
        status:
          finalStatus === "EXECUTED"
            ? "Approved"
            : finalStatus === "PENDING_APPROVAL"
            ? "Pending"
            : finalStatus === "REJECTED"
            ? "Rejected"
            : finalStatus,
        decision: evaluation.decision,
        reason: evaluation.reason,
        transactionReference: txReference,
        expiresAt: proposal.expiresAt.toISOString(),
      });
    } catch {
      // Vercel fallback store evaluation
      const state = getFallbackState();
      const wallet = state.wallets.find(
        (w) =>
          w.userId === userId &&
          (input.walletId ? w.id === input.walletId : true) &&
          (agentId ? w.agentId === agentId : true)
      );
      if (!wallet?.policy) {
        return NextResponse.json({ error: "Target wallet not found." }, { status: 404 });
      }
      if (state.proposals.some((p) => p.walletId === wallet.id && p.nonce === input.nonce)) {
        return NextResponse.json(
          { error: `Nonce ${input.nonce} already used. Replay rejected.`, code: "DUPLICATE_NONCE" },
          { status: 409 }
        );
      }

      const ownerUser = state.users.find((u) => u.id === userId);
      const amountUsd = Number(input.amount) * (DEMO_TOKEN_PRICES_USD[input.token] ?? 1);
      const policy = wallet.policy;
      const approvedList = safeJsonArray(policy.approvedRecipientsJson).map((r) => r.toLowerCase());
      const isAllowlisted = approvedList.includes(input.recipient.toLowerCase());
      const locked = ownerUser?.globalEmergencyLock || policy.emergencyLock || wallet.status !== "ACTIVE";

      let decision: "AUTO_APPROVED" | "HUMAN_APPROVAL_REQUIRED" | "REJECTED" = "HUMAN_APPROVAL_REQUIRED";
      let reason = `Routed to Human Approval Center under policy v${policy.version}.`;
      let status = "PENDING_APPROVAL";

      if (locked || amountUsd > policy.maxTransactionUsd || (policy.blockUnlistedRecipients && !isAllowlisted)) {
        decision = "REJECTED";
        status = "REJECTED";
        reason = locked
          ? "Blocked: wallet or global emergency lock active."
          : amountUsd > policy.maxTransactionUsd
          ? `Blocked: $${amountUsd.toFixed(2)} exceeds max transaction cap ($${policy.maxTransactionUsd}).`
          : "Blocked: recipient is not in approved allowlist.";
      } else if (amountUsd <= policy.autoApproveBelowUsd && isAllowlisted) {
        decision = "AUTO_APPROVED";
        status = "EXECUTED";
        reason = `Auto-approved under policy v${policy.version} autonomous cap.`;
      }

      const calldataHash = computeCalldataHash(`${wallet.address}:${input.token}:${input.recipient}:${input.amount}:${input.nonce}`);
      const payloadHash = computeProposalPayloadHash({
        requestId,
        amount: input.amount,
        token: input.token,
        recipient: input.recipient,
        chainId: wallet.chainId,
        calldataHash,
        nonce: input.nonce,
        policyVersion: policy.version,
        expiresAtIso: expiresAt.toISOString(),
      });

      const txHash =
        status === "EXECUTED" ? computeDeterministicTxHash(`${requestId}:${payloadHash}`) : null;

      state.proposals.unshift({
        id: `prop_${Date.now()}`,
        walletId: wallet.id,
        agentId: wallet.agentId,
        userId,
        requestId,
        nonce: input.nonce,
        amount: input.amount,
        amountUsd,
        token: input.token,
        recipient: input.recipient,
        calldataHash,
        purpose: input.purpose,
        network: wallet.network,
        chainId: wallet.chainId,
        policyVersion: policy.version,
        policyDecision: decision,
        policyChecksJson: JSON.stringify([
          { rule: "POLICY_EVALUATION", passed: decision !== "REJECTED", detail: reason, severity: "INFO" },
        ]),
        reason,
        status,
        payloadHash,
        expiresAt: expiresAt.toISOString(),
        createdAt: new Date().toISOString(),
        wallet: { name: wallet.name, address: wallet.address },
        agent: { name: wallet.agent.name },
        approval: null,
        transaction: txHash ? { txHash, isSimulated: true, signerType: "ERC4337_SIMULATED_SIGNER" } : null,
      });

      state.auditEvents.unshift({
        id: `aud_${Date.now()}`,
        userId,
        eventType: "PROPOSAL_SUBMITTED",
        actorType: "AI_AGENT",
        actorId: wallet.agent.name,
        requestId,
        policyVersion: policy.version,
        policyDecision: decision,
        txHash,
        summary: `${wallet.agent.name} proposed ${input.amount} ${input.token} -> ${decision}`,
        integrityHash: computeAuditIntegrityHash("0xfb", requestId),
        createdAt: new Date().toISOString(),
      });

      return NextResponse.json({
        requestId,
        status: status === "EXECUTED" ? "Approved" : status === "PENDING_APPROVAL" ? "Pending" : "Rejected",
        decision,
        reason,
        transactionReference: txHash,
        expiresAt: expiresAt.toISOString(),
      });
    }
  } catch (err) {
    console.error("Proposal error:", err);
    return NextResponse.json({ error: "Failed to process proposal." }, { status: 500 });
  }
}
