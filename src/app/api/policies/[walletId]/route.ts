import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession, verifyOwnerReauthentication } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/lib/audit";
import { getFallbackState } from "@/lib/demo-store";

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

  const data = parsed.data;

  try {
    const wallet = await prisma.agentWallet.findFirst({
      where: { id: walletId, userId: auth.user.id },
      include: { policy: true },
    });

    if (!wallet || !wallet.policy) {
      return NextResponse.json({ error: "Wallet policy not found." }, { status: 404 });
    }

    const previousConfig = {
      version: wallet.policy.version,
      maxTransactionUsd: wallet.policy.maxTransactionUsd,
      dailyLimitUsd: wallet.policy.dailyLimitUsd,
      weeklyLimitUsd: wallet.policy.weeklyLimitUsd,
      autoApproveBelowUsd: wallet.policy.autoApproveBelowUsd,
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
  } catch {
    const state = getFallbackState();
    const wallet = state.wallets.find((w) => w.id === walletId && w.userId === auth.user!.id);
    if (!wallet?.policy) return NextResponse.json({ error: "Wallet policy not found." }, { status: 404 });

    const nextVersion = wallet.policy.version + 1;
    const summary =
      data.changeSummary?.trim() ||
      `Updated policy to v${nextVersion}: max tx $${data.maxTransactionUsd}, daily $${data.dailyLimitUsd}.`;

    wallet.policy.versions.unshift({
      id: `pv_${Date.now()}`,
      policyId: wallet.policy.id,
      version: nextVersion,
      previousConfigJson: JSON.stringify({ maxTransactionUsd: wallet.policy.maxTransactionUsd }),
      newConfigJson: JSON.stringify({ maxTransactionUsd: data.maxTransactionUsd }),
      changeSummary: summary,
      updatedByEmail: auth.user.email,
      authMethod: reauth.authMethod,
      createdAt: new Date().toISOString(),
    });
    wallet.policy.version = nextVersion;
    wallet.policy.maxTransactionUsd = data.maxTransactionUsd;
    wallet.policy.dailyLimitUsd = data.dailyLimitUsd;
    wallet.policy.weeklyLimitUsd = data.weeklyLimitUsd;
    wallet.policy.autoApproveBelowUsd = data.autoApproveBelowUsd;
    wallet.policy.humanApprovalAboveUsd = data.humanApprovalAboveUsd;
    wallet.policy.allowedTokensJson = JSON.stringify(data.allowedTokens);
    wallet.policy.approvedRecipientsJson = JSON.stringify(data.approvedRecipients);
    wallet.policy.blockedRecipientsJson = JSON.stringify(data.blockedRecipients);
    wallet.policy.approvedContractsJson = JSON.stringify(data.approvedContracts);
    wallet.policy.blockUnlistedRecipients = data.blockUnlistedRecipients;
    wallet.policy.operatingHoursEnabled = data.operatingHoursEnabled;
    wallet.policy.allowedHoursStart = data.allowedHoursStart;
    wallet.policy.allowedHoursEnd = data.allowedHoursEnd;
    wallet.policy.emergencyLock = data.emergencyLock;

    return NextResponse.json({ policy: wallet.policy, version: nextVersion });
  }
}
