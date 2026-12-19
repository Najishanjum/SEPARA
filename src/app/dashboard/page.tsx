"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "viem";
import {
  Wallet,
  Cpu,
  Clock,
  ShieldCheck,
  Search,
  Send,
  X,
  Copy,
  Plus,
  Gift,
  Link2,
} from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { WalletOverview } from "@/components/dashboard/WalletOverview";
import { AgentCard, type AgentSummaryItem } from "@/components/dashboard/AgentCard";
import { AgentTable } from "@/components/dashboard/AgentTable";
import { TransactionTable } from "@/components/dashboard/TransactionTable";
import {
  TransactionDetailDrawer,
  type ProposalDetailRecord,
} from "@/components/dashboard/transaction-drawer";
import { WalletBalance } from "@/components/wallet/WalletBalance";
import { PermissionCardsStack } from "@/components/wallet/PermissionCard";
import { ActionButton } from "@/components/ui/buttons";
import { DemoBadge } from "@/components/ui/badges";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";
import { shortenAddress } from "@/lib/utils";

interface DashboardPayload {
  demoMode: boolean;
  demoPrices: Record<string, number>;
  metrics: {
    totalBalanceUsd: number;
    totalUsdc: number;
    totalEth: number;
    totalLockedUsdc: number;
    availableDailyLimitUsd: number;
    totalDailyLimitUsd: number;
    activeAgentsCount: number;
    pendingApprovalsCount: number;
    protectedTransactionsCount: number;
  };
  wallets: Array<{
    id: string;
    name: string;
    agentId: string;
    address: string;
    network: string;
    chainId: number;
    status: string;
    usdcBalance: number;
    ethBalance: number;
    lockedUsdc: number;
    balanceUsd: number;
    spentTodayUsd: number;
    dailyRemainingUsd: number;
    txCount: number;
    proposalCount: number;
    spentVolumeUsd: number;
    policy?: { dailyLimitUsd: number; maxTransactionUsd: number } | null;
    agent: { name: string };
  }>;
  recentProposals: ProposalDetailRecord[];
  securityEvents: Array<{ id: string }>;
}

export default function DashboardOverviewPage() {
  const router = useRouter();
  const { user, referral, selectedNetwork, refreshSession } = useDashboard();
  const { toast } = useToast();
  const { address: connectedAddress, isConnected, chain } = useAccount();
  const { data: liveBalance } = useBalance({
    address: connectedAddress,
    query: { enabled: Boolean(isConnected && connectedAddress) },
  });

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [agentFilter, setAgentFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "REVOKED">("ALL");
  const [timeFilter, setTimeFilter] = useState<"7D" | "30D" | "ALL">("30D");
  const [search, setSearch] = useState("");
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [depositToken, setDepositToken] = useState<"USDC" | "ETH">("USDC");
  const [depositAmount, setDepositAmount] = useState("");
  const [depositing, setDepositing] = useState(false);
  const [inspectedProposal, setInspectedProposal] =
    useState<ProposalDetailRecord | null>(null);
  const [visitKey, setVisitKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = (await res.json()) as DashboardPayload;
        setData(json);
        setVisitKey((k) => k + 1);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const agentItems: AgentSummaryItem[] = useMemo(() => {
    if (!data) return [];
    const mapped = data.wallets.map((w) => ({
      id: w.id,
      name: w.name,
      agentId: w.agentId,
      agentName: w.agent.name,
      address: w.address,
      status: w.status,
      txCount: w.txCount,
      proposalCount: w.proposalCount,
      spentVolumeUsd: w.spentVolumeUsd,
      dailyRemainingUsd: w.dailyRemainingUsd,
      dailyLimitUsd: w.policy?.dailyLimitUsd ?? 0,
    }));
    const filtered =
      agentFilter === "ALL"
        ? mapped
        : mapped.filter((a) => a.status === agentFilter);
    return filtered.sort((a, b) => b.spentVolumeUsd - a.spentVolumeUsd);
  }, [data, agentFilter]);

  const filteredProposals = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.recentProposals.slice(0, 6);
    return data.recentProposals
      .filter(
        (p) =>
          p.requestId.toLowerCase().includes(q) ||
          p.recipient.toLowerCase().includes(q) ||
          p.purpose.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [data, search]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-72 rounded-2xl bg-white/80 animate-pulse" />
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-[20px] bg-white/80 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-8 text-center text-sm text-[#55545A]">
        Unable to load dashboard telemetry.
      </div>
    );
  }

  const primaryWallet = data.wallets[0];
  const top3Agents = agentItems.slice(0, 3);
  const liveBalanceFormatted = liveBalance
    ? Number(formatUnits(liveBalance.value, liveBalance.decimals))
    : null;
  const liveNativeUsd =
    liveBalanceFormatted !== null &&
    (liveBalance?.symbol === "ETH" || liveBalance?.symbol === "WETH")
      ? liveBalanceFormatted * (data.demoPrices?.ETH ?? 3250)
      : null;

  async function handleDepositFunds(e: React.FormEvent) {
    e.preventDefault();
    if (!primaryWallet) return;
    const num = Number(depositAmount);
    if (!num || num <= 0) {
      toast({ title: "Enter a positive amount to deposit", tone: "error" });
      return;
    }
    setDepositing(true);
    try {
      const res = await fetch(`/api/wallets/${primaryWallet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DEPOSIT",
          token: depositToken,
          amount: num,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Deposit failed.");
      toast({
        title: `Deposited ${num} ${depositToken} to ${primaryWallet.name}`,
        tone: "success",
      });
      setDepositAmount("");
      setReceiveModalOpen(false);
      await loadDashboard();
    } catch (err) {
      toast({
        title: "Deposit failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "error",
      });
    } finally {
      setDepositing(false);
    }
  }

  return (
    <>
      {/* ============================================================
          MOBILE-FIRST DARK WALLET EXPERIENCE (< 1024px)
          Follows Reference 1 closely (#141318, Yellow, Violet, White)
         ============================================================ */}
      <div className="lg:hidden space-y-6 text-white">
        <WalletBalance
          ownerName={user?.name || "Owner"}
          walletName={primaryWallet?.name || (data.demoMode ? "Main Agent Treasury" : "Empty Owner Vault")}
          balanceUsd={data.metrics.totalBalanceUsd}
          usdcBalance={data.metrics.totalUsdc}
          isLocked={Boolean(user?.globalEmergencyLock)}
          onDepositClick={() => {
            if (primaryWallet) {
              setReceiveModalOpen(true);
            } else {
              router.push("/dashboard/wallets");
            }
          }}
        />

        {isConnected && connectedAddress && (
          <div className="rounded-[20px] bg-[#1C1B23] border border-white/[0.07] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="meta-label text-[#A6A4AE]">CONNECTED · {chain?.name || selectedNetwork}</p>
              <p className="font-mono-tabular text-xs text-white mt-0.5">
                {shortenAddress(connectedAddress, 6)}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-tabular text-sm font-semibold text-[#FFC52F]">
                {liveBalanceFormatted !== null
                  ? `${liveBalanceFormatted.toFixed(4)} ${liveBalance?.symbol ?? "ETH"}`
                  : "..."}
              </p>
            </div>
          </div>
        )}

        {!primaryWallet && (
          <div className="rounded-[22px] bg-[#1C1B23] border border-white/[0.08] p-5 space-y-3">
            <p className="meta-label text-[#FFC52F]">EMPTY STARTING STAGE</p>
            <p className="text-xs text-[#A6A4AE] leading-relaxed">
              Your vault starts at $0.00. Create an agent wallet to add funds and spending caps, or invite users with your referral code.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/wallets">
                <ActionButton variant="wallet" size="sm">
                  Create Agent Wallet
                </ActionButton>
              </Link>
              {referral && (
                <Link href="/dashboard/settings#referrals">
                  <ActionButton variant="secondaryDark" size="sm">
                    {referral.referralCode} ({referral.referralCount}/10)
                  </ActionButton>
                </Link>
              )}
            </div>
          </div>
        )}

        <PermissionCardsStack
          ownerName={user?.name || "Owner"}
          dailyRemainingUsd={data.metrics.availableDailyLimitUsd}
          dailyLimitUsd={data.metrics.totalDailyLimitUsd}
          pendingCount={data.metrics.pendingApprovalsCount}
          blockedCount={data.securityEvents.length}
        />

        {/* Quick Mobile Recent Activity */}
        <div className="rounded-[24px] bg-[#1C1B23] border border-white/[0.07] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="meta-label text-[#A6A4AE]">Recent Proposals</p>
            <Link href="/dashboard/transactions" className="text-xs text-[#FFC52F] font-medium">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {data.recentProposals.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setInspectedProposal(item)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {item.agent?.name}
                  </p>
                  <p className="text-xs text-[#A6A4AE] truncate">{item.purpose}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-tabular text-sm font-semibold text-white">
                    {item.amount} {item.token}
                  </p>
                  <p className="font-mono-tabular text-[10px] uppercase text-[#FFC52F]">
                    {item.status.replace(/_/g, " ")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================
          DESKTOP LIGHT FINTECH DASHBOARD (>= 1024px)
          Follows Reference 2 & Reference 3 proportions & typography
         ============================================================ */}
      <div className="hidden lg:block space-y-10">
        {/* Top Hero Header */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <FadeIn delay={0.1}>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                <span className="w-2 h-2 rounded-full bg-[#36B88A]" />
                FOR OWNERS · SEPARA SECURITY
              </span>
            </FadeIn>

            <WordReveal
              text="Your agent wallet."
              as="h1"
              className="font-display font-extrabold text-[48px] xl:text-[54px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
            />

            <FadeIn delay={0.25}>
              <p className="text-[15.5px] text-[#55545A] leading-[1.65]">
                Monitor your autonomous agents, control spending permissions, and keep every
                payment under your authority.
              </p>
            </FadeIn>
          </div>

          <FadeIn delay={0.3} className="flex items-center gap-3 shrink-0">
            {data.demoMode ? (
              <DemoBadge label="DEMO DATA · BASE SIMULATION" />
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                <span className="w-2 h-2 rounded-full bg-[#36B88A]" />
                {isConnected ? "LIVE WALLET LINKED" : "OWNER VAULT"}
              </span>
            )}
            <Link href="/dashboard/transactions?propose=1">
              <ActionButton withArrow>
                <Send className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                Propose Payment
              </ActionButton>
            </Link>
          </FadeIn>
        </div>

        {/* Live Connected Web3 Account Bar (when wallet is connected) */}
        {isConnected && connectedAddress && (
          <div className="rounded-[20px] bg-white border border-[#E8E8EB] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#36B88A]/12 border border-[#36B88A]/30 flex items-center justify-center text-[#1D855F]">
                <Link2 className="w-4 h-4" />
              </div>
              <div>
                <p className="meta-label text-[#92929A]">
                  CONNECTED ACCOUNT · {chain?.name || selectedNetwork}
                </p>
                <p className="font-mono-tabular text-sm font-semibold text-[#111111]">
                  {shortenAddress(connectedAddress, 6)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="meta-label text-[#92929A]">ON-CHAIN ACCOUNT BALANCE</p>
              <p className="font-mono-tabular text-lg font-bold text-[#111111]">
                {liveBalanceFormatted !== null
                  ? `${liveBalanceFormatted.toFixed(4)} ${liveBalance?.symbol ?? "ETH"}`
                  : "Fetching..."}
                {liveNativeUsd !== null && (
                  <span className="text-xs font-normal text-[#55545A] ml-2">
                    (≈ ${liveNativeUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* 4 Horizontal Statistic Cards with individual directional entrances & count-up */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
          <StatsCard
            label="Total wallet balance"
            numericValue={data.metrics.totalBalanceUsd}
            prefix="$"
            decimals={2}
            replayKey={visitKey}
            description={
              data.demoMode
                ? "Demo balance across Base vaults"
                : data.wallets.length === 0
                ? "Empty starting vault — add funds or create a wallet"
                : "Total balance across your agent vaults"
            }
            icon={Wallet}
            href="/dashboard/wallets"
            delay={0}
            entrance="left"
          />
          <StatsCard
            label="Active agents"
            numericValue={data.metrics.activeAgentsCount}
            minIntegers={2}
            replayKey={visitKey}
            description="Scoped ERC-4337 agent runtimes"
            icon={Cpu}
            href="/dashboard/wallets"
            delay={0.1}
            entrance="bottom"
          />
          <StatsCard
            label="Pending approvals"
            numericValue={data.metrics.pendingApprovalsCount}
            minIntegers={2}
            replayKey={visitKey}
            description="Awaiting independent human sign-off"
            icon={Clock}
            href="/dashboard/approvals"
            delay={0.2}
            entrance="right"
          />
          <StatsCard
            label="Protected transactions"
            numericValue={data.metrics.protectedTransactionsCount}
            replayKey={visitKey}
            description="Evaluated by server policy engine"
            icon={ShieldCheck}
            href="/dashboard/audit"
            delay={0.3}
            entrance="scale"
          />
        </div>

        {/* Large Wallet Overview Card or Empty Starting Stage */}
        {primaryWallet ? (
          <WalletOverview
            walletName={data.demoMode ? "Main Agent Treasury" : primaryWallet.name}
            network={selectedNetwork}
            address={primaryWallet.address}
            totalUsdcEquivalent={data.metrics.totalUsdc}
            totalBalanceUsd={data.metrics.totalBalanceUsd}
            availableBalanceUsd={data.metrics.totalBalanceUsd - data.metrics.totalLockedUsdc}
            lockedBalanceUsd={data.metrics.totalLockedUsdc}
            dailyLimitUsd={data.metrics.totalDailyLimitUsd}
            dailyRemainingUsd={data.metrics.availableDailyLimitUsd}
            isDemo={data.demoMode}
            replayKey={visitKey}
            onDepositClick={() => setReceiveModalOpen(true)}
          />
        ) : (
          <div className="rounded-[24px] bg-white border border-[#E8E8EB] p-6 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 rounded-[20px] bg-[#141318] text-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="meta-label text-[#A6A4AE]">{selectedNetwork} · NEW VAULT</span>
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-white font-mono-tabular text-[10px]">
                  EMPTY STAGE
                </span>
              </div>
              <div>
                <p className="meta-label text-[#A6A4AE]">Treasury Balance</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-[36px] font-semibold tracking-[-0.03em] text-white leading-none font-mono-tabular">
                    0.00
                  </span>
                  <span className="font-mono-tabular text-sm font-medium text-[#FFC52F]">
                    USDC
                  </span>
                </div>
                <p className="text-xs text-[#A6A4AE] mt-2">
                  Start clean at $0.00. Provision an agent wallet, set spending limits, or connect your Web3 wallet.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#111111] tracking-[-0.03em]">
                  Set up your permission-separated vault
                </h2>
                <p className="text-sm text-[#55545A] mt-1">
                  Your dashboard starts with zero balances and zero active agents. Create an agent wallet with your chosen budget or link your external Web3 account.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/dashboard/wallets">
                  <ActionButton>
                    <Plus className="w-4 h-4 mr-1.5 inline" />
                    Create Agent Wallet
                  </ActionButton>
                </Link>
                <Web3ConnectButton
                  savedAddress={user?.connectedWeb3Address}
                  onAddressSynced={() => refreshSession()}
                />
                {referral && (
                  <Link href="/dashboard/settings#referrals">
                    <ActionButton variant="secondary">
                      <Gift className="w-4 h-4 mr-1.5 inline text-[#6254F4]" />
                      {referral.referralCode} · {referral.referralCount}/{referral.rewardThreshold} Refs
                    </ActionButton>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Agent Activity / Leaderboard Section (Reference 3 layout) */}
        <section className="space-y-6 pt-2">
          <div className="space-y-2">
            <WordReveal
              text="Agent activity"
              as="h2"
              className="font-display font-extrabold text-[36px] tracking-[-0.045em] text-[#111111]"
            />
            <FadeIn delay={0.15}>
              <p className="text-[15px] text-[#55545A]">
                See how your autonomous agents are performing.
              </p>
            </FadeIn>
          </div>

          {/* Pill Filters + Time Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "ALL", label: "All agents" },
                  { id: "ACTIVE", label: "Active" },
                  { id: "PAUSED", label: "Paused" },
                  { id: "REVOKED", label: "Revoked" },
                ] as const
              ).map((f) => {
                const active = agentFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAgentFilter(f.id)}
                    className={`h-9 px-4 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#080808] text-white border-[#080808]"
                        : "bg-white text-[#111111] border-[#E8E8EB] hover:bg-[#F8F8F8]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {(
                [
                  { id: "7D", label: "Last 7 days" },
                  { id: "30D", label: "Last 30 days" },
                  { id: "ALL", label: "All time" },
                ] as const
              ).map((t) => {
                const active = timeFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimeFilter(t.id)}
                    className={`h-9 px-4 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#080808] text-white border-[#080808]"
                        : "bg-white text-[#111111] border-[#E8E8EB] hover:bg-[#F8F8F8]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Prominent Agent Cards (1st Black Highlighted, 2nd & 3rd White) */}
          {top3Agents.length > 0 && (
            <div className="grid md:grid-cols-3 gap-5">
              {top3Agents.map((ag, idx) => (
                <AgentCard
                  key={ag.id}
                  rank={idx + 1}
                  agent={ag}
                  highlighted={idx === 0}
                  delay={idx * 0.08}
                />
              ))}
            </div>
          )}

          {/* Full-width Agent Table */}
          <AgentTable agents={agentItems} />
        </section>

        {/* Recent Transactions Section */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-[24px] tracking-[-0.03em] text-[#111111]">
                Recent transactions
              </h2>
              <p className="text-xs text-[#55545A]">
                Click any row to inspect cryptographic bindings and policy evaluations.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#92929A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, recipient..."
                  className="h-9 pl-9 pr-4 rounded-full bg-white border border-[#E8E8EB] text-xs text-[#111111] placeholder:text-[#92929A] focus:outline-none focus:border-[#080808] w-56"
                />
              </div>
              <Link href="/dashboard/transactions">
                <ActionButton variant="secondary" size="sm">
                  View all
                </ActionButton>
              </Link>
            </div>
          </div>

          <TransactionTable
            proposals={filteredProposals}
            onSelect={(item) => setInspectedProposal(item)}
          />
        </section>
      </div>

      {/* Deposit / Receive Address Modal */}
      <AnimatePresence>
        {receiveModalOpen && primaryWallet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReceiveModalOpen(false)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 max-w-md w-full rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="meta-label text-[#92929A]">DEPOSIT TO SMART ACCOUNT</p>
                  <h3 className="font-display text-xl font-bold text-[#111111]">
                    {primaryWallet.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiveModalOpen(false)}
                  className="p-1.5 rounded-full text-[#92929A] hover:text-[#111111] hover:bg-[#F8F8F8]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#141318] text-white p-5 flex flex-col items-center gap-3 text-center">
                <div className="w-32 h-32 rounded-2xl bg-white p-2.5 grid grid-cols-5 gap-1">
                  {Array.from({ length: 25 }).map((_, i) => (
                    <div
                      key={i}
                      className={`rounded-[2px] ${
                        (i * 7 + primaryWallet.address.charCodeAt(i % 20)) % 2 === 0
                          ? "bg-[#141318]"
                          : "bg-transparent"
                      }`}
                    />
                  ))}
                </div>
                <p className="meta-label text-[#FFC52F]">
                  {primaryWallet.network} · Simulated Smart Account
                </p>
                <p className="font-mono-tabular text-xs text-white break-all">
                  {primaryWallet.address}
                </p>
              </div>

              <form onSubmit={handleDepositFunds} className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#55545A]">Add Balance to Vault</span>
                  <div className="flex gap-1.5">
                    {(["USDC", "ETH"] as const).map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => setDepositToken(tok)}
                        className={`px-3 py-1 rounded-full text-[11px] font-mono-tabular border cursor-pointer ${
                          depositToken === tok
                            ? "bg-[#080808] border-[#080808] text-white"
                            : "bg-[#F8F8F8] border-[#E8E8EB] text-[#55545A]"
                        }`}
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0.0001"
                    step="any"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder={depositToken === "USDC" ? "100.00" : "0.05"}
                    className="flex-1 h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                  />
                  <ActionButton type="submit" size="sm" loading={depositing}>
                    Add Funds
                  </ActionButton>
                </div>
              </form>

              <ActionButton
                variant="secondary"
                className="w-full"
                onClick={() => {
                  navigator.clipboard.writeText(primaryWallet.address);
                  toast({ title: "Deposit address copied", tone: "success" });
                }}
              >
                <Copy className="w-4 h-4 mr-1.5 inline" />
                Copy Deposit Address
              </ActionButton>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <TransactionDetailDrawer
        proposal={inspectedProposal}
        onClose={() => setInspectedProposal(null)}
      />
    </>
  );
}
