"use client";

import React, { useEffect, useState } from "react";
import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "viem";
import { Globe, Layers, Coins, Cpu, Clock } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { DemoBadge } from "@/components/ui/badges";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { BlockchainLogo } from "@/components/multichain/BlockchainLogos";
import { MultichainEcosystemSection } from "@/components/multichain/MultichainEcosystemSection";
import { MULTICHAIN_NETWORKS } from "@/lib/multichain";
import { formatUsd } from "@/lib/utils";

export default function MultichainDashboardPage() {
  const { address, isConnected, chain } = useAccount();
  const { data: liveNativeBalance } = useBalance({
    address,
    query: { enabled: Boolean(isConnected && address) },
  });

  const [demoBalanceUsd, setDemoBalanceUsd] = useState(12450);
  const [activeAgents, setActiveAgents] = useState(4);
  const [pendingApprovals, setPendingApprovals] = useState(3);
  const [visitKey, setVisitKey] = useState(1);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        setDemoBalanceUsd(json.metrics.totalBalanceUsd);
        setActiveAgents(json.metrics.activeAgentsCount);
        setPendingApprovals(json.metrics.pendingApprovalsCount);
        setVisitKey((k) => k + 1);
      })
      .catch(() => {});
  }, []);

  const evmNetworksCount = MULTICHAIN_NETWORKS.filter((n) => n.ecosystem === "EVM").length;
  const chartData = [
    { name: "Base", value: demoBalanceUsd, color: "#0052FF" },
    { name: "Ethereum", value: 0, color: "#627EEA" },
    { name: "Arbitrum", value: 0, color: "#28A0F0" },
    { name: "Optimism", value: 0, color: "#FF0420" },
    { name: "Polygon", value: 0, color: "#8247E5" },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <FadeIn>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                MULTICHAIN COMMAND CENTER
              </span>
              <DemoBadge label={isConnected ? "LIVE EOA + DEMO SANDBOX" : "DEMO PORTFOLIO"} />
            </div>
          </FadeIn>
          <WordReveal
            text="Multichain overview"
            as="h1"
            className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.18}>
            <p className="text-[15.5px] text-[#55545A]">
              One permission policy engine spanning EVM networks and planned non-EVM
              execution adapters.
            </p>
          </FadeIn>
        </div>

        <Web3ConnectButton variant="primary" />
      </div>

      {/* 5 Top Statistics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          label="Total Multichain Balance"
          numericValue={demoBalanceUsd}
          prefix="$"
          decimals={2}
          replayKey={visitKey}
          description="Base Demo Treasury"
          icon={Coins}
          entrance="left"
          delay={0}
        />
        <StatsCard
          label="Connected Networks"
          numericValue={isConnected ? 1 : evmNetworksCount}
          minIntegers={2}
          replayKey={visitKey}
          description={isConnected ? `Live: ${chain?.name}` : "EVM chains available"}
          icon={Globe}
          entrance="bottom"
          delay={0.08}
        />
        <StatsCard
          label="Supported Tokens"
          numericValue={2}
          minIntegers={2}
          replayKey={visitKey}
          description="USDC & ETH active"
          icon={Layers}
          entrance="bottom"
          delay={0.16}
        />
        <StatsCard
          label="Active Agent Wallets"
          numericValue={activeAgents}
          minIntegers={2}
          replayKey={visitKey}
          description="Scoped smart accounts"
          icon={Cpu}
          entrance="right"
          delay={0.24}
        />
        <StatsCard
          label="Pending Approvals"
          numericValue={pendingApprovals}
          minIntegers={2}
          replayKey={visitKey}
          description="Human auth queue"
          icon={Clock}
          entrance="scale"
          delay={0.32}
        />
      </div>

      {/* Live Connected Wallet Balance Card (Real wagmi data when connected) */}
      {isConnected && address && (
        <div className="rounded-[20px] bg-[#17151B] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="meta-label text-[#20B889]">LIVE CONNECTED OWNER WALLET</p>
            <p className="font-mono-tabular text-sm text-white">{address}</p>
            <p className="text-xs text-[#A6A4AE]">
              Active RPC Chain: {chain?.name || "Unknown"} (Chain ID {chain?.id})
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="meta-label text-[#A6A4AE]">Live Native Balance</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#FFC52F] mt-1">
              {liveNativeBalance
                ? `${Number(formatUnits(liveNativeBalance.value, liveNativeBalance.decimals)).toFixed(4)} ${liveNativeBalance.symbol}`
                : "Fetching..."}
            </p>
          </div>
        </div>
      )}

      {/* Portfolio Table + Distribution Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8E8EB] flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Network Portfolio
            </h2>
            <DemoBadge label="BASE DEMO ACTIVE" />
          </div>
          <div className="divide-y divide-[#E8E8EB]">
            {MULTICHAIN_NETWORKS.slice(0, 6).map((net) => {
              const pct =
                demoBalanceUsd > 0 && net.demoBalanceUsd > 0
                  ? Math.round((net.demoBalanceUsd / demoBalanceUsd) * 100)
                  : 0;
              return (
                <div
                  key={net.id}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <BlockchainLogo chainId={net.id} size={30} />
                    <div>
                      <p className="text-sm font-semibold text-[#111111]">{net.name}</p>
                      <p className="font-mono-tabular text-[11px] text-[#92929A]">
                        {net.nativeCurrency} · {net.integrationStatus}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <p className="text-sm font-semibold text-[#111111]">
                      {formatUsd(net.demoBalanceUsd)}
                    </p>
                    <p className="text-[11px] text-[#92929A]">{pct}% of portfolio</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[20px] bg-white border border-[#E8E8EB] p-6 flex flex-col justify-between">
          <div>
            <p className="meta-label text-[#92929A]">PORTFOLIO DISTRIBUTION</p>
            <h2 className="font-display text-lg font-bold text-[#111111] mt-1">
              Allocation by Network (USD)
            </h2>
          </div>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#73737D" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#73737D" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(17,17,17,0.04)" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #E8E8EB",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Ecosystem Explorer */}
      <MultichainEcosystemSection />
    </div>
  );
}
