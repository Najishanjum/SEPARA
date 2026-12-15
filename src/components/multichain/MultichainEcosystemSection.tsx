"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  X,
  Cpu,
  Sliders,
  Fingerprint,
  KeyRound,
  Blocks,
} from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { BlockchainLogo } from "@/components/multichain/BlockchainLogos";
import {
  MULTICHAIN_NETWORKS,
  type EcosystemGroup,
  type NetworkDefinition,
} from "@/lib/multichain";
import { useAccount, useSwitchChain } from "wagmi";
import { useToast } from "@/components/providers";

const HUB_ORBIT_NODES = [
  { id: "ethereum", label: "Ethereum", x: 92, y: 54 },
  { id: "base", label: "Base", x: 38, y: 128 },
  { id: "arbitrum", label: "Arbitrum", x: 48, y: 230 },
  { id: "polygon", label: "Polygon", x: 118, y: 294 },
  { id: "solana", label: "Solana", x: 318, y: 54 },
  { id: "sui", label: "Sui", x: 368, y: 128 },
  { id: "ton", label: "TON", x: 362, y: 230 },
  { id: "cosmos", label: "Cosmos", x: 292, y: 294 },
];

export function MultichainEcosystemSection() {
  const shouldReduceMotion = useReducedMotion();
  const { isConnected, chain } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { toast } = useToast();

  const [ecoFilter, setEcoFilter] = useState<"ALL" | EcosystemGroup>("ALL");
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkDefinition | null>(null);

  const visibleNetworks = useMemo(() => {
    if (ecoFilter === "ALL") return MULTICHAIN_NETWORKS;
    return MULTICHAIN_NETWORKS.filter((n) => n.ecosystem === ecoFilter);
  }, [ecoFilter]);

  return (
    <section id="ecosystems" className="relative z-10 py-24 border-t border-[#E8E8EB]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16 space-y-20">
        {/* 1. MULTICHAIN HERO */}
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <FadeIn>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                MULTICHAIN INFRASTRUCTURE / 001
              </span>
            </FadeIn>

            <WordReveal
              text={"One wallet.\nEvery ecosystem.\nOne security layer."}
              as="h2"
              className="font-display font-extrabold text-[40px] sm:text-[52px] tracking-[-0.055em] leading-[0.98] text-[#111111]"
            />

            <FadeIn delay={0.25}>
              <p className="text-[15.5px] sm:text-[17px] text-[#55545A] leading-[1.65] max-w-xl">
                Control autonomous transactions across multiple blockchain ecosystems with a
                universal permission and approval layer.
              </p>
            </FadeIn>

            <FadeIn delay={0.32} className="flex flex-wrap items-center gap-3">
              <a href="#ecosystem-explorer">
                <ActionButton size="lg" withArrow>
                  Explore Ecosystems
                </ActionButton>
              </a>
              <Web3ConnectButton variant="primary" />
            </FadeIn>
          </div>

          {/* Right Animated SVG Multichain Hub */}
          <div className="lg:col-span-6">
            <div className="rounded-[28px] bg-[#17151B] text-white border border-white/[0.08] p-6 sm:p-8 shadow-[0_32px_80px_-24px_rgba(23,21,27,0.6)]">
              <div className="flex items-center justify-between mb-4">
                <span className="meta-label text-[#A6A4AE]">
                  UNIVERSAL POLICY HUB · EVM &amp; NON-EVM
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#20B889]/15 text-[#20B889] font-mono-tabular text-[10px]">
                  BASE LIVE
                </span>
              </div>

              <div className="relative w-full aspect-[4/3] max-w-[440px] mx-auto">
                <svg viewBox="0 0 410 340" className="w-full h-full" aria-hidden="true">
                  {/* Orbit rings */}
                  <ellipse
                    cx="205"
                    cy="170"
                    rx="158"
                    ry="118"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="1"
                    fill="none"
                  />
                  <ellipse
                    cx="205"
                    cy="170"
                    rx="95"
                    ry="68"
                    stroke="rgba(98,84,244,0.28)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    fill="none"
                  />

                  {/* Animated stroke-dash connection lines to central hub */}
                  {HUB_ORBIT_NODES.map((node, idx) => (
                    <motion.line
                      key={node.id}
                      x1="205"
                      y1="170"
                      x2={node.x}
                      y2={node.y}
                      stroke={idx < 4 ? "rgba(98,84,244,0.55)" : "rgba(255,197,46,0.35)"}
                      strokeWidth="1.4"
                      strokeDasharray="5 5"
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : { strokeDashoffset: [0, -40] }
                      }
                      transition={{
                        duration: 3 + (idx % 3),
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                  ))}
                </svg>

                {/* Central Policy Engine Node */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 rounded-2xl bg-[#6254F4] border border-white/25 p-3 text-center shadow-xl">
                  <ShieldCheck className="w-5 h-5 text-[#FFC52E] mx-auto mb-1" />
                  <p className="font-display text-xs font-bold text-white leading-tight">
                    SEPARA Policy
                  </p>
                  <p className="font-mono-tabular text-[9px] text-white/75 mt-0.5">
                    Universal Guard
                  </p>
                </div>

                {/* Connected Chain Nodes */}
                {HUB_ORBIT_NODES.map((node) => (
                  <div
                    key={node.id}
                    style={{
                      left: `${(node.x / 410) * 100}%`,
                      top: `${(node.y / 340) * 100}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#25242D] border border-white/15 flex items-center justify-center shadow-lg">
                      <BlockchainLogo chainId={node.id} size={24} />
                    </div>
                    <span className="font-mono-tabular text-[9.5px] text-[#A6A4AE]">
                      {node.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 2. ECOSYSTEM EXPLORER */}
        <div id="ecosystem-explorer" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="meta-label text-[#92929A]">ECOSYSTEM EXPLORER</span>
              <h3 className="font-display font-extrabold text-[32px] sm:text-[40px] tracking-[-0.045em] text-[#111111]">
                Supported &amp; planned networks.
              </h3>
              <p className="text-sm text-[#55545A]">
                Accurate live, connected, available, and coming-soon status for every
                ecosystem.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "ALL", label: "All Ecosystems (19)" },
                  { id: "EVM", label: "EVM Ecosystem (8)" },
                  { id: "NON_EVM", label: "Non-EVM (7)" },
                  { id: "ADDITIONAL", label: "Additional (4)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEcoFilter(tab.id)}
                  className={`h-9 px-4 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    ecoFilter === tab.id
                      ? "bg-[#080808] border-[#080808] text-white"
                      : "bg-white border-[#E8E8EB] text-[#111111] hover:bg-[#F8F8F8]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleNetworks.map((net, idx) => {
              const liveConnected = isConnected && chain?.id === net.chainId;
              const statusLabel = liveConnected ? "Connected" : net.integrationStatus;

              return (
                <motion.button
                  key={net.id}
                  type="button"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, delay: (idx % 8) * 0.05 }}
                  whileHover={{ y: -5, transition: { duration: 0.2 } }}
                  onClick={() => setSelectedNetwork(net)}
                  className="group relative overflow-hidden rounded-[20px] bg-white border border-[#E8E8EB] hover:border-[#C5C5CE] hover:shadow-[0_18px_40px_-18px_rgba(17,17,17,0.16)] p-5 text-left flex flex-col justify-between gap-4 transition-all cursor-pointer"
                >
                  {/* Traveling hairline accent on hover */}
                  <span
                    className="absolute top-0 left-0 h-[2px] w-0 group-hover:w-full transition-all duration-300"
                    style={{ backgroundColor: net.brandColor }}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <motion.div
                      initial={shouldReduceMotion ? false : { scale: 0.85 }}
                      whileInView={{ scale: 1 }}
                      viewport={{ once: true, amount: "some" }}
                      transition={{ duration: 0.35, delay: (idx % 8) * 0.05 }}
                    >
                      <BlockchainLogo chainId={net.id} size={36} />
                    </motion.div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono-tabular text-[10px] uppercase tracking-wider ${
                        statusLabel === "Live" || statusLabel === "Connected"
                          ? "bg-[#20B889]/12 text-[#178764]"
                          : statusLabel === "Available"
                          ? "bg-[#6254F4]/12 text-[#5243E8]"
                          : "bg-[#F7F7F6] text-[#73737D] border border-[#E7E7EA]"
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <div>
                    <p className="meta-label text-[#73737D]">{net.ecosystemLabel}</p>
                    <h4 className="font-display text-lg font-bold text-[#111111] mt-0.5">
                      {net.name}
                    </h4>
                    <p className="font-mono-tabular text-xs text-[#73737D] mt-1">
                      {net.nativeCurrency}
                      {net.chainId ? ` · Chain ID ${net.chainId}` : " · Non-EVM"}
                      {net.supportedAssetsCount > 0
                        ? ` · ${net.supportedAssetsCount} assets`
                        : ""}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E8E8EB] flex items-center justify-between text-xs font-semibold text-[#111111]">
                    <span>Explore network</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 3. UNIVERSAL POLICY ENGINE FLOW */}
        <div className="rounded-[24px] bg-white border border-[#E8E8EB] p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <span className="meta-label text-[#6254F4]">UNIVERSAL POLICY ENGINE</span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tracking-[-0.03em]">
              One permission boundary across every chain adapter.
            </h3>
          </div>

          <div className="grid sm:grid-cols-5 gap-3">
            {[
              { step: "01", title: "AI Agent", sub: "Proposes payment", icon: Cpu, dark: false },
              { step: "02", title: "Universal Policy Engine", sub: "Limits & allowlists", icon: Sliders, dark: true, color: "#6254F4" },
              { step: "03", title: "Independent Human Approval", sub: "Cryptographic binding", icon: Fingerprint, dark: true, color: "#FFC52E" },
              { step: "04", title: "Chain Signing Adapter", sub: "Fresh re-validation", icon: KeyRound, dark: false },
              { step: "05", title: "Blockchain Execution", sub: "Immutable audit log", icon: Blocks, dark: false },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className={`rounded-2xl p-4 border ${
                    item.dark
                      ? "bg-[#17151B] text-white border-[#17151B]"
                      : "bg-[#F8F8F8] text-[#111111] border-[#E8E8EB]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Icon
                      className="w-4 h-4"
                      style={item.color ? { color: item.color } : undefined}
                    />
                    <span className="font-mono-tabular text-[10px] opacity-60">
                      {item.step}
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-snug">{item.title}</p>
                  <p className="text-[11px] opacity-70 mt-0.5">{item.sub}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Network Detail Modal */}
      <AnimatePresence>
        {selectedNetwork && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedNetwork(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="relative z-10 max-w-md w-full rounded-[24px] bg-white border border-[#E8E8EB] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <BlockchainLogo chainId={selectedNetwork.id} size={40} />
                  <div>
                    <span className="meta-label text-[#73737D]">
                      {selectedNetwork.ecosystemLabel}
                    </span>
                    <h4 className="font-display text-xl font-bold text-[#111111]">
                      {selectedNetwork.name}
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNetwork(null)}
                  className="p-1.5 rounded-full text-[#92929A] hover:text-[#111111]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[#55545A] leading-relaxed">
                {selectedNetwork.description}
              </p>

              <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#73737D]">Integration Status</span>
                  <span className="font-mono-tabular font-semibold text-[#111111]">
                    {selectedNetwork.integrationStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#73737D]">Adapter Architecture</span>
                  <span className="font-mono-tabular text-[#111111]">
                    {selectedNetwork.adapterModel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#73737D]">Native Token</span>
                  <span className="font-mono-tabular text-[#111111]">
                    {selectedNetwork.nativeCurrency}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedNetwork(null)}
                >
                  Close
                </ActionButton>
                {selectedNetwork.chainId && isConnected && (
                  <ActionButton
                    size="sm"
                    onClick={async () => {
                      try {
                        await switchChainAsync({ chainId: selectedNetwork.chainId! });
                        toast({
                          title: `Switched to ${selectedNetwork.name}`,
                          tone: "success",
                        });
                        setSelectedNetwork(null);
                      } catch {
                        toast({
                          title: `Failed to switch to ${selectedNetwork.name}`,
                          tone: "error",
                        });
                      }
                    }}
                  >
                    Switch Wallet Network
                  </ActionButton>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
