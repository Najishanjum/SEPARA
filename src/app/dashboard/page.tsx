"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Wallet,
  Cpu,
  Clock,
  ShieldCheck,
  Search,
  Send,
  X,
  Copy,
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
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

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
  const { user, selectedNetwork } = useDashboard();
  const { toast } = useToast();

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [agentFilter, setAgentFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "REVOKED">("ALL");
  const [timeFilter, setTimeFilter] = useState<"7D" | "30D" | "ALL">("30D");
  const [search, setSearch] = useState("");
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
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

  return (
    <>
      {/* ============================================================
          MOBILE-FIRST DARK WALLET EXPERIENCE (< 1024px)
          Follows Reference 1 closely (#141318, Yellow, Violet, White)
         ============================================================ */}
      <div className="lg:hidden space-y-6 text-white">
        <WalletBalance
          ownerName={user?.name || "Owner"}
          walletName={primaryWallet?.name || "Main Agent Treasury"}
          balanceUsd={data.metrics.totalBalanceUsd}
          usdcBalance={data.metrics.totalUsdc}
          isLocked={Boolean(user?.globalEmergencyLock)}
          onDepositClick={() => setReceiveModalOpen(true)}
        />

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
            <DemoBadge label="DEMO DATA · BASE SIMULATION" />
            <Link href="/dashboard/transactions?propose=1">
              <ActionButton withArrow>
                <Send className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                Propose Payment
              </ActionButton>
            </Link>
          </FadeIn>
        </div>

        {/* 4 Horizontal Statistic Cards with individual directional entrances & count-up */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
          <StatsCard
            label="Total wallet balance"
            numericValue={data.metrics.totalBalanceUsd}
            prefix="$"
            decimals={2}
            replayKey={visitKey}
            description="Demo balance across Base vaults"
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

        {/* Large Wallet Overview Card */}
        {primaryWallet && (
          <WalletOverview
            walletName="Main Agent Treasury"
            network={selectedNetwork}
            address={primaryWallet.address}
            totalUsdcEquivalent={data.metrics.totalUsdc}
            totalBalanceUsd={data.metrics.totalBalanceUsd}
            availableBalanceUsd={data.metrics.totalBalanceUsd - data.metrics.totalLockedUsdc}
            lockedBalanceUsd={data.metrics.totalLockedUsdc}
            dailyLimitUsd={data.metrics.totalDailyLimitUsd}
            dailyRemainingUsd={data.metrics.availableDailyLimitUsd}
            replayKey={visitKey}
            onDepositClick={() => setReceiveModalOpen(true)}
          />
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

              <ActionButton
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
