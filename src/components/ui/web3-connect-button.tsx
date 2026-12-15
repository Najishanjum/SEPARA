"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { useAccount, useDisconnect, useSwitchChain } from "wagmi";
import { base, mainnet, arbitrum, optimism, polygon, baseSepolia } from "wagmi/chains";
import { Wallet, Check, Copy, LogOut, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { shortenAddress } from "@/lib/utils";
import { useToast } from "@/components/providers";
import { WalletConnectModal } from "@/components/ui/WalletConnectModal";
import {
  MetaMaskLogo,
  BitgetLogo,
  SubWalletLogo,
  TrustWalletLogo,
  CoinbaseWalletLogo,
  WalletConnectLogo,
} from "@/components/ui/wallet-logos";

const emptySubscribe = () => () => {};

function getWalletMiniIcon(id?: string) {
  switch (id) {
    case "metamask":
      return <MetaMaskLogo size={18} />;
    case "bitget":
      return <BitgetLogo size={18} />;
    case "subwallet":
      return <SubWalletLogo size={18} />;
    case "trust":
      return <TrustWalletLogo size={18} />;
    case "coinbase":
      return <CoinbaseWalletLogo size={18} />;
    case "walletconnect":
      return <WalletConnectLogo size={18} />;
    default:
      return <Wallet className="w-3.5 h-3.5 text-[#55545A]" strokeWidth={1.8} />;
  }
}

export function Web3ConnectButton({
  savedAddress,
  onAddressSynced,
  variant = "pill",
}: {
  savedAddress?: string | null;
  onAddressSynced?: (address: string | null) => void;
  variant?: "pill" | "primary";
}) {
  const { address, isConnected, chain } = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [connectedMeta, setConnectedMeta] = useState<{ id: string; name: string } | null>(
    null
  );

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!mounted) return;
    if (isConnected && address && address !== savedAddress) {
      fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectedWeb3Address: address }),
      })
        .then(() => onAddressSynced?.(address))
        .catch(() => {});
    }
  }, [mounted, isConnected, address, savedAddress, onAddressSynced]);

  if (!mounted) {
    return (
      <div className="h-9 w-36 rounded-full bg-white border border-[#E8E8EB] animate-pulse" />
    );
  }

  function copyAddress() {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    toast({ title: "Wallet address copied", tone: "info" });
    setTimeout(() => setCopied(false), 1800);
  }

  const displayAddress = address || savedAddress;

  return (
    <div className="relative">
      {isConnected && address ? (
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="h-9 px-3 rounded-full bg-white border border-[#E8E8EB] hover:border-[#111111]/30 flex items-center gap-2 text-xs font-mono-tabular text-[#111111] transition-colors cursor-pointer"
        >
          {getWalletMiniIcon(connectedMeta?.id)}
          <span>{shortenAddress(address, 4)}</span>
          <span className="hidden sm:inline text-[#92929A]">
            {chain?.name || "Base"}
          </span>
          <ChevronDown className="w-3 h-3 text-[#92929A]" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={
            variant === "primary"
              ? "h-[46px] px-5 rounded-full bg-[#080808] hover:bg-[#282828] text-white text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              : "h-9 px-3.5 rounded-full bg-white border border-[#E8E8EB] hover:border-[#111111]/30 text-xs font-medium text-[#111111] flex items-center gap-2 transition-colors cursor-pointer"
          }
        >
          <Wallet className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span className="font-mono-tabular">
            {displayAddress ? shortenAddress(displayAddress, 4) : "Connect Wallet"}
          </span>
        </button>
      )}

      {/* Connected Wallet Dropdown */}
      <AnimatePresence>
        {menuOpen && isConnected && address && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#202024] text-white border border-white/10 shadow-2xl p-4 z-50 space-y-3"
            >
              <div className="p-3 rounded-xl bg-[#2A2A30] border border-white/[0.06]">
                <p className="meta-label text-[#A6A4AE]">
                  {connectedMeta?.name || "Connected EVM Wallet"}
                </p>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono-tabular text-xs text-white">
                    {shortenAddress(address, 6)}
                  </span>
                  <button
                    type="button"
                    onClick={copyAddress}
                    className="text-[#A6A4AE] hover:text-white p-1 cursor-pointer"
                    aria-label="Copy connected wallet address"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#36B88A]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="meta-label text-[#A6A4AE]">Switch EVM Network</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: base.id, label: "Base" },
                    { id: mainnet.id, label: "Ethereum" },
                    { id: arbitrum.id, label: "Arbitrum" },
                    { id: optimism.id, label: "Optimism" },
                    { id: polygon.id, label: "Polygon" },
                    { id: baseSepolia.id, label: "Base Sepolia" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => switchChain({ chainId: c.id })}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                        chain?.id === c.id
                          ? "bg-[#FFC52F] border-[#FFC52F] text-[#141318]"
                          : "bg-[#2A2A30] border-white/[0.06] text-[#A6A4AE] hover:text-white"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setModalOpen(true);
                  }}
                  className="flex-1 h-9 rounded-xl bg-[#2A2A30] hover:bg-[#34343C] text-xs font-medium text-white cursor-pointer"
                >
                  Switch Wallet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    disconnect();
                    setConnectedMeta(null);
                    fetch("/api/auth/me", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ connectedWeb3Address: null }),
                    }).then(() => onAddressSynced?.(null));
                    setMenuOpen(false);
                  }}
                  className="h-9 px-3 rounded-xl bg-[#E96C75]/15 hover:bg-[#E96C75]/25 text-[#E96C75] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <WalletConnectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConnectedWalletMeta={(meta) => setConnectedMeta(meta)}
      />
    </div>
  );
}
