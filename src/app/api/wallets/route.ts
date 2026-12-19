import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDeterministicSmartAddress } from "@/lib/crypto";
import { getWalletSpendingStats } from "@/lib/policy-engine";
import { recordAuditEvent } from "@/lib/audit";
import { getFallbackDashboard, getFallbackState } from "@/lib/demo-store";
import { DEMO_EMAIL } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const wallets = await prisma.agentWallet.findMany({
      where: { userId: auth.user.id },
      include: { agent: true, policy: true },
      orderBy: { createdAt: "desc" },
    });

    const enriched = await Promise.all(
      wallets.map(async (w) => {
        const stats = await getWalletSpendingStats(w.id);
        const dailyLimit = w.policy?.dailyLimitUsd ?? 0;
        return {
          ...w,
          spentTodayUsd: stats.spentTodayUsd,
          spentWeekUsd: stats.spentWeekUsd,
          dailyRemainingUsd: Math.max(0, dailyLimit - stats.spentTodayUsd),
        };
      })
    );

    return NextResponse.json({ wallets: enriched });
  } catch {
    const fb = getFallbackDashboard(auth.user);
    return NextResponse.json({ wallets: fb.wallets });
  }
}

const createWalletSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().min(4).max(240),
  agentName: z.string().min(2).max(80),
  agentDescription: z.string().min(4).max(240),
  framework: z.string().min(2).max(60).default("Custom MCP"),
  network: z.enum(["Base", "Base Sepolia"]).default("Base"),
  initialUsdc: z.number().min(0).max(1000000).default(0),
  initialEth: z.number().min(0).max(100).default(0),
  allowedTokens: z.array(z.enum(["USDC", "ETH"])).min(1).default(["USDC"]),
  dailyLimitUsd: z.number().positive().max(100000).default(500),
  maxTransactionUsd: z.number().positive().max(50000).default(100),
  autoApproveBelowUsd: z.number().min(0).max(10000).default(10),
  approvedRecipients: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const body = await req.json();
  const parsed = createWalletSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid agent wallet configuration." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const chainId = data.network === "Base" ? 8453 : 84532;
  const address = generateDeterministicSmartAddress(
    `${auth.user.id}:${data.name}:${Date.now()}:${Math.random()}`
  );

  try {
    const created = await prisma.$transaction(async (tx) => {
      const agent = await tx.agent.create({
        data: {
          userId: auth.user!.id,
          name: data.agentName.trim(),
          description: data.agentDescription.trim(),
          framework: data.framework,
          status: "ACTIVE",
        },
      });

      const wallet = await tx.agentWallet.create({
        data: {
          userId: auth.user!.id,
          agentId: agent.id,
          name: data.name.trim(),
          description: data.description.trim(),
          address,
          network: data.network,
          chainId,
          status: "ACTIVE",
          usdcBalance: data.initialUsdc,
          ethBalance: data.initialEth,
          lockedUsdc: 0,
          isDemo: auth.user!.email === DEMO_EMAIL,
        },
      });

      const policy = await tx.walletPolicy.create({
        data: {
          walletId: wallet.id,
          version: 1,
          maxTransactionUsd: data.maxTransactionUsd,
          dailyLimitUsd: data.dailyLimitUsd,
          weeklyLimitUsd: data.dailyLimitUsd * 5,
          autoApproveBelowUsd: data.autoApproveBelowUsd,
          humanApprovalAboveUsd: data.autoApproveBelowUsd,
          allowedTokensJson: JSON.stringify(data.allowedTokens),
          approvedRecipientsJson: JSON.stringify(data.approvedRecipients),
          blockedRecipientsJson: JSON.stringify([]),
          approvedContractsJson: JSON.stringify(["0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"]),
          blockUnlistedRecipients: data.approvedRecipients.length > 0,
          updatedByUserId: auth.user!.id,
        },
      });

      await tx.policyVersion.create({
        data: {
          policyId: policy.id,
          version: 1,
          previousConfigJson: JSON.stringify({}),
          newConfigJson: JSON.stringify({
            maxTransactionUsd: data.maxTransactionUsd,
            dailyLimitUsd: data.dailyLimitUsd,
            autoApproveBelowUsd: data.autoApproveBelowUsd,
            allowedTokens: data.allowedTokens,
          }),
          changeSummary: "Initial policy provisioned at ERC-4337 wallet creation.",
          updatedByEmail: auth.user!.email,
          authMethod: "OWNER_SESSION",
        },
      });

      return { agent, wallet, policy };
    });

    await recordAuditEvent({
      userId: auth.user.id,
      walletId: created.wallet.id,
      eventType: "WALLET_CREATED",
      actorType: "HUMAN_OWNER",
      actorId: auth.user.email,
      policyVersion: 1,
      summary: `Provisioned Agent Wallet "${created.wallet.name}" (${created.wallet.address.slice(0, 10)}...) on ${created.wallet.network}.`,
    });

    return NextResponse.json({ wallet: created.wallet, agent: created.agent, policy: created.policy });
  } catch {
    const state = getFallbackState();
    const agent = {
      id: `ag_${Date.now()}`,
      userId: auth.user.id,
      name: data.agentName.trim(),
      description: data.agentDescription.trim(),
      framework: data.framework,
      status: "ACTIVE",
    };
    const policy = {
      id: `pol_${Date.now()}`,
      version: 1,
      maxTransactionUsd: data.maxTransactionUsd,
      dailyLimitUsd: data.dailyLimitUsd,
      weeklyLimitUsd: data.dailyLimitUsd * 5,
      autoApproveBelowUsd: data.autoApproveBelowUsd,
      humanApprovalAboveUsd: data.autoApproveBelowUsd,
      allowedTokensJson: JSON.stringify(data.allowedTokens),
      approvedRecipientsJson: JSON.stringify(data.approvedRecipients),
      blockedRecipientsJson: JSON.stringify([]),
      approvedContractsJson: JSON.stringify(["0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"]),
      blockUnlistedRecipients: data.approvedRecipients.length > 0,
      operatingHoursEnabled: false,
      allowedHoursStart: 0,
      allowedHoursEnd: 23,
      emergencyLock: false,
      versions: [],
    };
    const wallet = {
      id: `wal_${Date.now()}`,
      userId: auth.user.id,
      agentId: agent.id,
      name: data.name.trim(),
      description: data.description.trim(),
      address,
      network: data.network,
      chainId,
      status: "ACTIVE",
      usdcBalance: data.initialUsdc,
      ethBalance: data.initialEth,
      lockedUsdc: 0,
      isDemo: auth.user.email === DEMO_EMAIL,
      lastActivityAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      agent,
      policy,
    };
    state.agents.push(agent);
    state.wallets.unshift(wallet);
    return NextResponse.json({ wallet, agent, policy });
  }
}
