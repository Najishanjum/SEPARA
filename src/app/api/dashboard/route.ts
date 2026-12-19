import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_TOKEN_PRICES_USD } from "@/lib/crypto";
import { getWalletSpendingStats } from "@/lib/policy-engine";
import { getFallbackDashboard } from "@/lib/demo-store";
import { DEMO_EMAIL } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const userId = auth.user.id;
  const isDemoUser = auth.user.email === DEMO_EMAIL;

  try {
    const [wallets, pendingProposals, recentProposals, transactions, securityEvents] =
      await Promise.all([
        prisma.agentWallet.findMany({
          where: { userId },
          include: { agent: true, policy: true },
          orderBy: { createdAt: "asc" },
        }),
        prisma.paymentProposal.findMany({
          where: { userId, status: "PENDING_APPROVAL" },
          include: { wallet: true, agent: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.paymentProposal.findMany({
          where: { userId },
          include: { wallet: true, agent: true, transaction: true, approval: true },
          orderBy: { createdAt: "desc" },
          take: 30,
        }),
        prisma.transaction.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 40,
        }),
        prisma.securityEvent.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
      ]);

    // If a freshly registered user has zero wallets on a DB, still show clean empty or demo state
    let totalBalanceUsd = 0;
    let totalUsdc = 0;
    let totalEth = 0;
    let totalLockedUsdc = 0;
    let totalDailyLimitUsd = 0;
    let totalDailyRemainingUsd = 0;
    let activeAgentsCount = 0;

    const walletSummaries = await Promise.all(
      wallets.map(async (w) => {
        const usdcUsd = w.usdcBalance * DEMO_TOKEN_PRICES_USD.USDC;
        const ethUsd = w.ethBalance * DEMO_TOKEN_PRICES_USD.ETH;
        const balanceUsd = usdcUsd + ethUsd;
        const stats = await getWalletSpendingStats(w.id);
        const dailyLimit = w.policy?.dailyLimitUsd ?? 0;
        const dailyRemaining =
          w.status === "ACTIVE" && !w.policy?.emergencyLock && !auth.user!.globalEmergencyLock
            ? Math.max(0, dailyLimit - stats.spentTodayUsd)
            : 0;

        const walletTxs = transactions.filter((t) => t.walletId === w.id && t.status === "EXECUTED");
        const spentVolumeUsd = walletTxs.reduce((acc, t) => acc + t.amountUsd, 0);
        const proposalCount = recentProposals.filter((p) => p.walletId === w.id).length;

        totalBalanceUsd += balanceUsd;
        totalUsdc += w.usdcBalance;
        totalEth += w.ethBalance;
        totalLockedUsdc += w.lockedUsdc;
        if (w.status === "ACTIVE") {
          activeAgentsCount += 1;
          totalDailyLimitUsd += dailyLimit;
          totalDailyRemainingUsd += dailyRemaining;
        }

        return {
          ...w,
          balanceUsd,
          spentTodayUsd: stats.spentTodayUsd,
          spentWeekUsd: stats.spentWeekUsd,
          dailyRemainingUsd: dailyRemaining,
          txCount: walletTxs.length,
          proposalCount,
          spentVolumeUsd,
        };
      })
    );

    const protectedCountBaseline = isDemoUser ? 120 : 0;
    const protectedTransactionsCount = protectedCountBaseline + recentProposals.length;

    return NextResponse.json({
      user: auth.user,
      demoMode: isDemoUser,
      demoPrices: DEMO_TOKEN_PRICES_USD,
      metrics: {
        totalBalanceUsd,
        totalUsdc,
        totalEth,
        totalLockedUsdc,
        availableDailyLimitUsd: totalDailyRemainingUsd,
        totalDailyLimitUsd,
        activeAgentsCount,
        pendingApprovalsCount: pendingProposals.length,
        protectedTransactionsCount,
      },
      wallets: walletSummaries,
      pendingProposals,
      recentProposals,
      transactions,
      securityEvents,
    });
  } catch {
    return NextResponse.json(getFallbackDashboard(auth.user));
  }
}
