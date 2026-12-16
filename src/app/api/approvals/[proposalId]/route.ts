import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession, verifyOwnerReauthentication } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeProposalPayloadHash, signApprovalBinding } from "@/lib/crypto";
import { executeAuthorizedProposal } from "@/lib/signer";
import { recordAuditEvent } from "@/lib/audit";
import { approveFallbackProposal } from "@/lib/demo-store";

const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().max(240).optional(),
  password: z.string().optional(),
  firebaseIdToken: z.string().optional(),
  authMode: z
    .enum(["OWNER_PASSWORD", "WEBAUTHN_PASSKEY", "WEBAUTHN_SIMULATION", "FIREBASE_REAUTH"])
    .optional(),
  webauthnAssertion: z
    .object({
      credentialId: z.string().optional(),
      challenge: z.string().optional(),
    })
    .optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ proposalId: string }> }
) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { proposalId } = await context.params;
  const body = await req.json();
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval payload." }, { status: 400 });
  }

  const reauth = await verifyOwnerReauthentication({
    userId: auth.user.id,
    userEmail: auth.user.email,
    password: parsed.data.password,
    authMode: parsed.data.authMode,
    firebaseIdToken: parsed.data.firebaseIdToken,
    webauthnAssertion: parsed.data.webauthnAssertion,
  });

  if (!reauth.ok) {
    return NextResponse.json({ error: reauth.error }, { status: 401 });
  }

  try {
    const proposal = await prisma.paymentProposal.findFirst({
      where: { id: proposalId, userId: auth.user.id },
      include: { wallet: { include: { policy: true } }, agent: true, approval: true },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    }

    if (proposal.status !== "PENDING_APPROVAL" || proposal.approval) {
      return NextResponse.json(
        { error: `Proposal is immutable in status ${proposal.status} and cannot be re-decided.` },
        { status: 409 }
      );
    }

    if (proposal.expiresAt < new Date()) {
      await prisma.paymentProposal.update({
        where: { id: proposal.id },
        data: { status: "EXPIRED", reason: "Approval window expired." },
      });
      return NextResponse.json({ error: "Proposal expired." }, { status: 410 });
    }

    const recomputedHash = computeProposalPayloadHash({
      requestId: proposal.requestId,
      amount: proposal.amount,
      token: proposal.token,
      recipient: proposal.recipient,
      chainId: proposal.chainId,
      calldataHash: proposal.calldataHash,
      nonce: proposal.nonce,
      policyVersion: proposal.policyVersion,
      expiresAtIso: proposal.expiresAt.toISOString(),
    });

    if (recomputedHash !== proposal.payloadHash) {
      return NextResponse.json(
        { error: "Integrity failure: canonical proposal hash mismatch." },
        { status: 400 }
      );
    }

    const signatureDigest = signApprovalBinding({
      proposalId: proposal.id,
      userId: auth.user.id,
      payloadHash: proposal.payloadHash,
      decision: parsed.data.decision,
      authMethod: reauth.authMethod,
    });

    await prisma.$transaction(async (tx) => {
      await tx.humanApproval.create({
        data: {
          proposalId: proposal.id,
          userId: auth.user!.id,
          decision: parsed.data.decision,
          authMethod: reauth.authMethod,
          signatureDigest,
          boundPayloadHash: proposal.payloadHash,
          reason: parsed.data.reason || null,
        },
      });

      await tx.paymentProposal.update({
        where: { id: proposal.id },
        data: {
          status: parsed.data.decision === "APPROVED" ? "APPROVED" : "REJECTED",
          reason:
            parsed.data.decision === "APPROVED"
              ? `Cryptographically bound owner approval granted (${reauth.authMethod}).`
              : parsed.data.reason || "Rejected by human owner.",
        },
      });
    });

    await recordAuditEvent({
      userId: auth.user.id,
      walletId: proposal.walletId,
      proposalId: proposal.id,
      requestId: proposal.requestId,
      eventType: parsed.data.decision === "APPROVED" ? "APPROVAL_GRANTED" : "APPROVAL_REJECTED",
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      humanIntent: proposal.humanIntent,
      policyVersion: proposal.policyVersion,
      policyDecision: proposal.policyDecision,
      humanDecision: parsed.data.decision,
      summary: `Owner ${parsed.data.decision.toLowerCase()} ${proposal.requestId} (${proposal.amount} ${proposal.token}) via ${reauth.authMethod}.`,
      metadata: {
        boundPayloadHash: proposal.payloadHash,
        signatureDigest,
      },
    });

    if (parsed.data.decision === "REJECTED") {
      return NextResponse.json({ status: "REJECTED", signatureDigest });
    }

    const execution = await executeAuthorizedProposal(proposal.id);
    if (!execution.ok) {
      return NextResponse.json({ error: execution.error, status: "FAILED" }, { status: 400 });
    }

    return NextResponse.json({
      status: "EXECUTED",
      txHash: execution.txHash,
      signatureDigest,
      boundPayloadHash: proposal.payloadHash,
    });
  } catch {
    const res = approveFallbackProposal({
      proposalId,
      userId: auth.user.id,
      decision: parsed.data.decision,
      authMethod: reauth.authMethod,
      reason: parsed.data.reason,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json(res);
  }
}
