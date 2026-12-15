"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Search, Check } from "lucide-react";
import { useAccount, useSwitchChain } from "wagmi";
import { MULTICHAIN_NETWORKS, type NetworkDefinition } from "@/lib/multichain";
import { BlockchainLogo } from "@/components/multichain/BlockchainLogos";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

export function NetworkSelectorDropdown() {
  const { selectedNetwork, setSelectedNetwork } = useDashboard();
  const { isConnected, chain } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>("base");

  const activeNet = useMemo(() => {
    if (isConnected && chain) {
      const matched = MULTICHAIN_NETWORKS.find((n) => n.chainId === chain.id);
      if (matched) return matched;
    }
    return (
      MULTICHAIN_NETWORKS.find((n) => n.id === activeId) ??
      MULTICHAIN_NETWORKS.find((n) => n.name === selectedNetwork) ??
      MULTICHAIN_NETWORKS[0]
    );
  }, [isConnected, chain, activeId, selectedNetwork]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (n: NetworkDefinition) =>
      !q ||
      n.name.toLowerCase().includes(q) ||
      n.nativeCurrency.toLowerCase().includes(q);

    return [
      {
        title: "EVM Ecosystem",
        items: MULTICHAIN_NETWORKS.filter((n) => n.ecosystem === "EVM" && match(n)),
      },
      {
        title: "Non-EVM Ecosystem",
        items: MULTICHAIN_NETWORKS.filter((n) => n.ecosystem === "NON_EVM" && match(n)),
      },
      {
        title: "Additional Ecosystems",
        items: MULTICHAIN_NETWORKS.filter((n) => n.ecosystem === "ADDITIONAL" && match(n)),
      },
    ].filter((g) => g.items.length > 0);
  }, [query]);

  async function handleSelectNetwork(net: NetworkDefinition) {
    if (net.integrationStatus === "Coming Soon" || !net.chainId) {
      toast({
        title: `${net.name} adapter coming soon`,
        description: `${net.adapterModel}. Non-EVM transaction execution is not yet live.`,
        tone: "info",
      });
      return;
    }

    setActiveId(net.id);
    if (net.id === "base") {
      setSelectedNetwork("Base");
    }

    if (isConnected && net.chainId) {
      try {
        await switchChainAsync({ chainId: net.chainId });
        toast({ title: `Switched wallet to ${net.name}`, tone: "success" });
      } catch (err) {
        toast({
          title: `Could not switch to ${net.name}`,
          description:
            err instanceof Error
              ? err.message
              : "Wallet rejected network switch or chain unsupported.",
          tone: "error",
        });
      }
    } else {
      toast({
        title: `Selected ${net.name} (${net.nativeCurrency})`,
        description: "Connect an EVM wallet to switch live RPC chains.",
        tone: "info",
      });
    }
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="h-9 px-3 rounded-full bg-white border border-[#E8E8EB] hover:border-[#111111]/30 flex items-center gap-2 text-xs font-medium text-[#111111] transition-colors cursor-pointer"
      >
        <BlockchainLogo chainId={activeNet.id} size={18} />
        <span>{activeNet.name}</span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#36B88A]" />
        <ChevronDown className="w-3.5 h-3.5 text-[#92929A]" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-[#E8E8EB] shadow-[0_24px_60px_-15px_rgba(17,17,17,0.2)] p-3 z-50 space-y-3"
            >
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative"
              >
                <Search className="w-3.5 h-3.5 text-[#92929A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search networks..."
                  className="w-full h-9 pl-8 pr-3 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-xs text-[#111111] focus:outline-none focus:border-[#080808]"
                />
              </motion.div>

              <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                {filteredGroups.map((group) => (
                  <div key={group.title} className="space-y-1">
                    <p className="meta-label text-[#92929A] px-2">{group.title}</p>
                    {group.items.map((net, idx) => {
                      const isSelected = activeNet.id === net.id;
                      const isComingSoon = net.integrationStatus === "Coming Soon";
                      return (
                        <motion.button
                          key={net.id}
                          type="button"
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: Math.min(idx, 8) * 0.025 }}
                          onClick={() => handleSelectNetwork(net)}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#080808] text-white"
                              : "hover:bg-[#F8F8F8] text-[#111111]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <BlockchainLogo chainId={net.id} size={22} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{net.name}</p>
                              <p
                                className={`font-mono-tabular text-[10px] ${
                                  isSelected ? "text-white/65" : "text-[#92929A]"
                                }`}
                              >
                                {net.nativeCurrency} ·{" "}
                                {net.supportedAssetsCount > 0
                                  ? `${net.supportedAssetsCount} assets`
                                  : "Adapter planned"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono-tabular text-[9.5px] ${
                                net.integrationStatus === "Live"
                                  ? "bg-[#36B88A]/18 text-[#20B889]"
                                  : isComingSoon
                                  ? isSelected
                                    ? "bg-white/10 text-white/70"
                                    : "bg-[#F8F8F8] text-[#92929A]"
                                  : isSelected
                                  ? "bg-white/15 text-white"
                                  : "bg-[#6254F4]/10 text-[#6254F4]"
                              }`}
                            >
                              {isSelected && isConnected ? "Connected" : net.integrationStatus}
                            </span>
                            {isSelected && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 450, damping: 24 }}
                              >
                                <Check className="w-3.5 h-3.5 text-[#FFC52F]" />
                              </motion.span>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
