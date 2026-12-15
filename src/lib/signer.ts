import { prisma } from "@/lib/prisma";
import { computeDeterministicTxHash, verifyApprovalBinding } from "@/lib/crypto";
import { evaluatePaymentProposal } from "@/lib/policy-engine";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";

export async function executeAuthorizedProposal(proposalId: string): Promise<{
  ok: boolean;
  txHash?: string;
  error?: string;
}> {
  const proposal = await prisma.paymentProposal.findUnique({
    where: { id: proposalId },
    include: {
      wallet: {
        include: {
          policy: true,
          agent: true,
          user: { select: { id: true, globalEmergencyLock: true } },
        },
      },
      approval: true,
      transaction: true,
    },
  });

  if (!proposal || !proposal.wallet || !proposal.wallet.policy) {
    return { ok: false, error: "Fail-closed: proposal or wallet policy missing." };
  }

  if (proposal.transaction && proposal.transaction.status === "EXECUTED") {
    return { ok: false, error: "Replay prevented: proposal already executed." };
  }

  // 1. Check expiration
  if (proposal.expiresAt < new Date()) {
    await prisma.paymentProposal.update({
      where: { id: proposal.id },
      data: { status: "EXPIRED", reason: "Proposal expired before signer execution." },
    });
    return { ok: false, error: "Proposal expired before execution." };
  }

  // 2. Check policy version drift
  if (proposal.policyVersion !== proposal.wallet.policy.version) {
    await recordSecurityEvent({
      userId: proposal.userId,
      walletId: proposal.walletId,
      severity: "HIGH",
      category: "POLICY_DRIFT_BLOCKED",
      title: "Signer blocked execution due to policy version mismatch",
      description: `Proposal ${proposal.requestId} was evaluated under policy v${proposal.policyVersion}, but active policy is now v${proposal.wallet.policy.version}.`,
      blockedAction: `Sign ${proposal.requestId}`,
      actor: "SecureSigner",
    });
    await prisma.paymentProposal.update({
      where: { id: proposal.id },
      data: { status: "REJECTED", reason: "Policy version changed since proposal creation; fresh evaluation required." },
    });
    return { ok: false, error: "Fail-closed: policy version changed since proposal creation." };
  }

  // 3. Verify cryptographic human approval binding if human approval was required
  if (proposal.policyDecision === "HUMAN_APPROVAL_REQUIRED") {
    if (!proposal.approval || proposal.approval.decision !== "APPROVED") {
      return { ok: false, error: "Fail-closed: missing human owner approval." };
    }
    const validBinding = verifyApprovalBinding({
      proposalId: proposal.id,
      userId: proposal.approval.userId,
      payloadHash: proposal.payloadHash,
      decision: "APPROVED",
      authMethod: proposal.approval.authMethod,
      signatureDigest: proposal.approval.signatureDigest,
    });
    if (!validBinding || proposal.approval.boundPayloadHash !== proposal.payloadHash) {
      await recordSecurityEvent({
        userId: proposal.userId,
        walletId: proposal.walletId,
        severity: "CRITICAL",
        category: "SIGNATURE_BINDING_MISMATCH",
        title: "Approval cryptographic binding verification failed",
        description: `Signer rejected ${proposal.requestId}: approval binding did not match canonical proposal hash.`,
        blockedAction: `Sign ${proposal.requestId}`,
        actor: "SecureSigner",
      });
      return { ok: false, error: "Fail-closed: cryptographic approval binding verification failed." };
    }
  } else if (proposal.policyDecision !== "AUTO_APPROVED") {
    return { ok: false, error: "Fail-closed: proposal was not approved by policy engine." };
  }

  // 4. Fresh policy evaluation right before signing (never sign stale policy check)
  const freshEval = await evaluatePaymentProposal({
    walletId: proposal.walletId,
    amount: proposal.amount,
    token: proposal.token,
    recipient: proposal.recipient,
    contractAddress: proposal.contractAddress,
  });

  if (freshEval.decision === "REJECTED") {
    await prisma.paymentProposal.update({
      where: { id: proposal.id },
      data: {
        status: "FAILED",
        reason: `Fail-closed at signer gate: ${freshEval.reason}`,
      },
    });
    await recordAuditEvent({
      userId: proposal.userId,
      walletId: proposal.walletId,
      proposalId: proposal.id,
      requestId: proposal.requestId,
      eventType: "TX_FAILED",
      actorType: "SECURE_SIGNER",
      actorId: "ERC4337_SIMULATED_SIGNER",
      policyVersion: freshEval.policyVersion,
      policyDecision: freshEval.decision,
      signerResult: "REJECTED_AT_SIGNER_GATE",
      summary: `Signer aborted ${proposal.requestId}: ${freshEval.reason}`,
    });
    return { ok: false, error: `Fail-closed at signer gate: ${freshEval.reason}` };
  }

  // 5. Execute simulated ERC-4337 transaction & deduct simulated wallet balance atomically
  const numericAmount = Number(proposal.amount);
  const txHash = computeDeterministicTxHash(`${proposal.requestId}:${proposal.payloadHash}`);
  const blockNumber = 24891000 + Math.floor(Math.random() * 9000);

  await prisma.$transaction(async (tx) => {
    const balanceUpdate =
      proposal.token.toUpperCase() === "USDC"
        ? { usdcBalance: { decrement: numericAmount }, lastActivityAt: new Date() }
        : { ethBalance: { decrement: numericAmount }, lastActivityAt: new Date() };

    await tx.agentWallet.update({
      where: { id: proposal.walletId },
      data: balanceUpdate,
    });

    await tx.paymentProposal.update({
      where: { id: proposal.id },
      data: { status: "EXECUTED" },
    });

    await tx.transaction.create({
      data: {
        proposalId: proposal.id,
        walletId: proposal.walletId,
        userId: proposal.userId,
        txHash,
        network: proposal.network,
        chainId: proposal.chainId,
        token: proposal.token.toUpperCase(),
        amount: proposal.amount,
        amountUsd: proposal.amountUsd,
        recipient: proposal.recipient,
        status: "EXECUTED",
        signerType: "ERC4337_SIMULATED_SIGNER",
        isSimulated: true,
        blockNumber,
        gasUsed: "48210",
        executedAt: new Date(),
      },
    });
  });

  await recordAuditEvent({
    userId: proposal.userId,
    walletId: proposal.walletId,
    proposalId: proposal.id,
    requestId: proposal.requestId,
    eventType: "TX_EXECUTED",
    actorType: "SECURE_SIGNER",
    actorId: "ERC4337_SIMULATED_SIGNER",
    humanIntent: proposal.humanIntent,
    policyVersion: proposal.policyVersion,
    policyDecision: proposal.policyDecision,
    humanDecision: proposal.approval?.decision ?? "AUTO_APPROVED",
    signerResult: "EXECUTED_SIMULATED_USEROP",
    txHash,
    summary: `Executed ${proposal.amount} ${proposal.token} to ${proposal.recipient.slice(0, 10)}... (Simulated Base ERC-4337 UserOp).`,
  });

  return { ok: true, txHash };
}
