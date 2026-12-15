import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAgentRequest, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeCalldataHash, computeProposalPayloadHash } from "@/lib/crypto";
import { evaluatePaymentProposal } from "@/lib/policy-engine";
import { executeAuthorizedProposal } from "@/lib/signer";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";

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
      // Allow authenticated dashboard owner to invoke the Agent Proposal Simulator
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

    // Resolve target wallet belonging to user (and agent if authenticated via API key)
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

    // Check nonce uniqueness per wallet (replay protection)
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

    const requestId = `req_${crypto.randomBytes(8).toString("hex")}`;
    const expiresAt = new Date(Date.now() + input.expiresInMinutes * 60 * 1000);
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

    // Strict Agent Isolation: NEVER expose private keys, approval tokens, or policy-edit credentials.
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
  } catch (err) {
    console.error("Proposal error:", err);
    return NextResponse.json({ error: "Failed to process proposal." }, { status: 500 });
  }
}
