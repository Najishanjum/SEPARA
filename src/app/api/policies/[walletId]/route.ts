import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession, verifyOwnerReauthentication } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, recordSecurityEvent } from "@/lib/audit";

const updatePolicySchema = z.object({
  maxTransactionUsd: z.number().positive().max(1000000),
  dailyLimitUsd: z.number().positive().max(1000000),
  weeklyLimitUsd: z.number().positive().max(5000000),
  autoApproveBelowUsd: z.number().min(0).max(100000),
  humanApprovalAboveUsd: z.number().min(0).max(100000),
  allowedTokens: z.array(z.enum(["USDC", "ETH"])).min(1),
  approvedRecipients: z.array(z.string()),
  blockedRecipients: z.array(z.string()),
  approvedContracts: z.array(z.string()),
  blockUnlistedRecipients: z.boolean(),
  operatingHoursEnabled: z.boolean(),
  allowedHoursStart: z.number().int().min(0).max(23),
  allowedHoursEnd: z.number().int().min(0).max(23),
  emergencyLock: z.boolean(),
  changeSummary: z.string().min(3).max(240).optional(),
  password: z.string().optional(),
  authMode: z.enum(["OWNER_PASSWORD", "WEBAUTHN_PASSKEY", "WEBAUTHN_SIMULATION"]).optional(),
  webauthnAssertion: z
    .object({
      credentialId: z.string().optional(),
      challenge: z.string().optional(),
    })
    .optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ walletId: string }> }
) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { walletId } = await context.params;
  const body = await req.json();
  const parsed = updatePolicySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid policy configuration." },
      { status: 400 }
    );
  }

  const wallet = await prisma.agentWallet.findFirst({
    where: { id: walletId, userId: auth.user.id },
    include: { policy: true },
  });

  if (!wallet || !wallet.policy) {
    return NextResponse.json({ error: "Wallet policy not found." }, { status: 404 });
  }

  // Enforce independent owner re-authentication for every policy change
  const reauth = await verifyOwnerReauthentication({
    userId: auth.user.id,
    password: parsed.data.password,
    authMode: parsed.data.authMode,
    webauthnAssertion: parsed.data.webauthnAssertion,
  });

  if (!reauth.ok) {
    await recordSecurityEvent({
      userId: auth.user.id,
      walletId: wallet.id,
      severity: "MEDIUM",
      category: "AUTH_CHALLENGE",
      title: "Failed owner authentication on policy modification",
      description: `Rejected policy edit attempt on ${wallet.name}: ${reauth.error}`,
      blockedAction: `PUT /api/policies/${wallet.id}`,
      actor: auth.user.email,
      resolved: true,
    });
    return NextResponse.json({ error: reauth.error }, { status: 401 });
  }

  const data = parsed.data;
  const previousConfig = {
    version: wallet.policy.version,
    maxTransactionUsd: wallet.policy.maxTransactionUsd,
    dailyLimitUsd: wallet.policy.dailyLimitUsd,
    weeklyLimitUsd: wallet.policy.weeklyLimitUsd,
    autoApproveBelowUsd: wallet.policy.autoApproveBelowUsd,
    humanApprovalAboveUsd: wallet.policy.humanApprovalAboveUsd,
    allowedTokens: JSON.parse(wallet.policy.allowedTokensJson),
    approvedRecipients: JSON.parse(wallet.policy.approvedRecipientsJson),
    blockedRecipients: JSON.parse(wallet.policy.blockedRecipientsJson),
    approvedContracts: JSON.parse(wallet.policy.approvedContractsJson),
    blockUnlistedRecipients: wallet.policy.blockUnlistedRecipients,
    operatingHoursEnabled: wallet.policy.operatingHoursEnabled,
    allowedHoursStart: wallet.policy.allowedHoursStart,
    allowedHoursEnd: wallet.policy.allowedHoursEnd,
    emergencyLock: wallet.policy.emergencyLock,
  };

  const nextVersion = wallet.policy.version + 1;
  const newConfig = {
    version: nextVersion,
    maxTransactionUsd: data.maxTransactionUsd,
    dailyLimitUsd: data.dailyLimitUsd,
    weeklyLimitUsd: data.weeklyLimitUsd,
    autoApproveBelowUsd: data.autoApproveBelowUsd,
    humanApprovalAboveUsd: data.humanApprovalAboveUsd,
    allowedTokens: data.allowedTokens,
    approvedRecipients: data.approvedRecipients.map((s) => s.trim()).filter(Boolean),
    blockedRecipients: data.blockedRecipients.map((s) => s.trim()).filter(Boolean),
    approvedContracts: data.approvedContracts.map((s) => s.trim()).filter(Boolean),
    blockUnlistedRecipients: data.blockUnlistedRecipients,
    operatingHoursEnabled: data.operatingHoursEnabled,
    allowedHoursStart: data.allowedHoursStart,
    allowedHoursEnd: data.allowedHoursEnd,
    emergencyLock: data.emergencyLock,
  };

  const summary =
    data.changeSummary?.trim() ||
    `Updated policy to v${nextVersion}: max tx $${data.maxTransactionUsd}, daily $${data.dailyLimitUsd}, auto-approve < $${data.autoApproveBelowUsd}.`;

  const updatedPolicy = await prisma.$transaction(async (tx) => {
    const p = await tx.walletPolicy.update({
      where: { id: wallet.policy!.id },
      data: {
        version: nextVersion,
        maxTransactionUsd: data.maxTransactionUsd,
        dailyLimitUsd: data.dailyLimitUsd,
        weeklyLimitUsd: data.weeklyLimitUsd,
        autoApproveBelowUsd: data.autoApproveBelowUsd,
        humanApprovalAboveUsd: data.humanApprovalAboveUsd,
        allowedTokensJson: JSON.stringify(newConfig.allowedTokens),
        approvedRecipientsJson: JSON.stringify(newConfig.approvedRecipients),
        blockedRecipientsJson: JSON.stringify(newConfig.blockedRecipients),
        approvedContractsJson: JSON.stringify(newConfig.approvedContracts),
        blockUnlistedRecipients: data.blockUnlistedRecipients,
        operatingHoursEnabled: data.operatingHoursEnabled,
        allowedHoursStart: data.allowedHoursStart,
        allowedHoursEnd: data.allowedHoursEnd,
        emergencyLock: data.emergencyLock,
        updatedByUserId: auth.user!.id,
      },
    });

    await tx.policyVersion.create({
      data: {
        policyId: p.id,
        version: nextVersion,
        previousConfigJson: JSON.stringify(previousConfig),
        newConfigJson: JSON.stringify(newConfig),
        changeSummary: summary,
        updatedByEmail: auth.user!.email,
        authMethod: reauth.authMethod,
      },
    });

    return p;
  });

  await recordAuditEvent({
    userId: auth.user.id,
    walletId: wallet.id,
    eventType: "POLICY_UPDATED",
    actorType: "HUMAN_OWNER",
    actorId: auth.user.email,
    policyVersion: nextVersion,
    summary: `[v${nextVersion}] ${summary}`,
    metadata: { authMethod: reauth.authMethod },
  });

  return NextResponse.json({ policy: updatedPolicy, version: nextVersion });
}
