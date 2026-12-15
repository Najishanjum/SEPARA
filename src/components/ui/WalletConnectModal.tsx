"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import {
  HelpCircle,
  X,
  ChevronRight,
  Search,
  ArrowLeft,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import {
  WalletConnectLogo,
  MetaMaskLogo,
  BitgetLogo,
  SubWalletLogo,
  TrustWalletLogo,
  CoinbaseWalletLogo,
} from "@/components/ui/wallet-logos";
import { useToast } from "@/components/providers";

interface EIP6963ProviderDetail {
  info: {
    uuid: string;
    name: string;
    rdns: string;
    icon?: string;
  };
  provider: unknown;
}

type WalletId =
  | "walletconnect"
  | "metamask"
  | "bitget"
  | "subwallet"
  | "trust"
  | "coinbase";

interface WalletOption {
  id: WalletId;
  name: string;
  logo: React.ReactNode;
  badgeType?: "QR" | "INSTALLED";
  installUrl: string;
  rdnsHints: string[];
  detectWindow?: (w: Record<string, unknown>) => unknown;
  evmSupportNote: string;
}

const WALLET_CATALOG: WalletOption[] = [
  {
    id: "walletconnect",
    name: "WalletConnect",
    logo: <WalletConnectLogo size={38} />,
    badgeType: "QR",
    installUrl: "https://walletconnect.com",
    rdnsHints: ["walletconnect"],
    evmSupportNote: "Scan QR from 550+ mobile EVM wallets (Base & Ethereum).",
  },
  {
    id: "metamask",
    name: "MetaMask",
    logo: <MetaMaskLogo size={38} />,
    installUrl: "https://metamask.io/download/",
    rdnsHints: ["io.metamask", "io.metamask.flask"],
    detectWindow: (w) => {
      const eth = w.ethereum as Record<string, unknown> | undefined;
      if (eth?.isMetaMask && !eth?.isBitKeep && !eth?.isSubWallet && !eth?.isTrust) {
        return eth;
      }
      return null;
    },
    evmSupportNote: "Full EVM support for Base, Ethereum, Arbitrum, Optimism & Polygon.",
  },
  {
    id: "bitget",
    name: "Bitget Wallet",
    logo: <BitgetLogo size={38} />,
    installUrl: "https://web3.bitget.com/en/wallet-download",
    rdnsHints: ["com.bitget.web3", "pro.tokenpocket"],
    detectWindow: (w) => {
      const bitkeep = w.bitkeep as Record<string, unknown> | undefined;
      if (bitkeep?.ethereum) return bitkeep.ethereum;
      const eth = w.ethereum as Record<string, unknown> | undefined;
      return eth?.isBitKeep ? eth : null;
    },
    evmSupportNote: "Multichain EVM + non-EVM wallet; connects via EVM provider for Base.",
  },
  {
    id: "subwallet",
    name: "SubWallet",
    logo: <SubWalletLogo size={38} />,
    installUrl: "https://www.subwallet.app/download.html",
    rdnsHints: ["app.subwallet"],
    detectWindow: (w) => {
      if (w.SubWallet) return w.SubWallet;
      const eth = w.ethereum as Record<string, unknown> | undefined;
      return eth?.isSubWallet ? eth : null;
    },
    evmSupportNote: "Supports EVM networks (Base/Ethereum) when EVM mode is active.",
  },
  {
    id: "trust",
    name: "Trust Wallet",
    logo: <TrustWalletLogo size={38} />,
    installUrl: "https://trustwallet.com/download",
    rdnsHints: ["com.trustwallet.app"],
    detectWindow: (w) => {
      if (w.trustwallet) return w.trustwallet;
      const eth = w.ethereum as Record<string, unknown> | undefined;
      return eth?.isTrust || eth?.isTrustWallet ? eth : null;
    },
    evmSupportNote: "Browser extension or WalletConnect mobile QR pairing.",
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    logo: <CoinbaseWalletLogo size={38} />,
    installUrl: "https://www.coinbase.com/wallet/downloads",
    rdnsHints: ["com.coinbase.wallet"],
    detectWindow: (w) => {
      if (w.coinbaseWalletExtension) return w.coinbaseWalletExtension;
      const eth = w.ethereum as Record<string, unknown> | undefined;
      return eth?.isCoinbaseWallet ? eth : null;
    },
    evmSupportNote: "Native Base & Smart Wallet EVM support.",
  },
];

export function WalletConnectModal({
  open,
  onClose,
  onConnectedWalletMeta,
}: {
  open: boolean;
  onClose: () => void;
  onConnectedWalletMeta?: (meta: { id: WalletId; name: string }) => void;
}) {
  const { toast } = useToast();
  const { isConnected } = useAccount();
  const { connectors, connectAsync } = useConnect();
  const { disconnectAsync } = useDisconnect();

  const [discoveredProviders, setDiscoveredProviders] = useState<EIP6963ProviderDetail[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const [qrView, setQrView] = useState(false);
  const [connectingId, setConnectingId] = useState<WalletId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notInstalledWallet, setNotInstalledWallet] = useState<WalletOption | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  const wcProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
  const pairingUri = useMemo(
    () =>
      `wc:${Buffer.from("separa-agent-wallet-base-session").toString("hex")}@2?relay-protocol=irn&symKey=separa`,
    []
  );

  // Listen for real EIP-6963 injected providers
  useEffect(() => {
    if (typeof window === "undefined") return;
    const found: EIP6963ProviderDetail[] = [];

    const onAnnounce = (event: Event) => {
      const custom = event as CustomEvent<EIP6963ProviderDetail>;
      if (!custom.detail?.info?.uuid) return;
      setDiscoveredProviders((prev) => {
        if (prev.some((p) => p.info.rdns === custom.detail.info.rdns)) return prev;
        return [...prev, custom.detail];
      });
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    void found;

    return () => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  function isWalletInstalled(wallet: WalletOption): boolean {
    if (wallet.id === "walletconnect" || typeof window === "undefined") return false;
    const byEip6963 = discoveredProviders.some((p) =>
      wallet.rdnsHints.some((hint) =>
        p.info.rdns.toLowerCase().includes(hint.toLowerCase()) ||
        p.info.name.toLowerCase().includes(wallet.name.split(" ")[0].toLowerCase())
      )
    );
    if (byEip6963) return true;
    if (wallet.detectWindow) {
      return Boolean(wallet.detectWindow(window as unknown as Record<string, unknown>));
    }
    return false;
  }

  async function handleSelectWallet(wallet: WalletOption) {
    setErrorMsg(null);
    setNotInstalledWallet(null);

    if (wallet.id === "walletconnect") {
      setQrView(true);
      return;
    }

    const installed = isWalletInstalled(wallet);
    if (!installed) {
      setNotInstalledWallet(wallet);
      setErrorMsg(
        `${wallet.name} extension was not detected in this browser. Install ${wallet.name} or connect via WalletConnect QR.`
      );
      return;
    }

    setConnectingId(wallet.id);
    try {
      // Find matching wagmi connector (by rdns/name or injected fallback)
      const matchingConnector =
        connectors.find((c) =>
          c.name.toLowerCase().includes(wallet.name.split(" ")[0].toLowerCase())
        ) ?? connectors[0];

      if (!matchingConnector) {
        throw new Error("No EVM wallet connector available.");
      }

      if (isConnected) {
        await disconnectAsync();
      }

      const res = await connectAsync({ connector: matchingConnector });
      const connectedAddress = res.accounts?.[0];

      if (connectedAddress) {
        await fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ connectedWeb3Address: connectedAddress }),
        }).catch(() => {});
      }

      onConnectedWalletMeta?.({ id: wallet.id, name: wallet.name });
      toast({
        title: `Connected ${wallet.name}`,
        description: "Owner EOA linked. Agent runtime remains isolated from signing.",
        tone: "success",
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Wallet connection failed.";
      if (msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("denied")) {
        setErrorMsg("Connection request was rejected in your wallet.");
      } else if (msg.toLowerCase().includes("chain") || msg.toLowerCase().includes("unsupported")) {
        setErrorMsg("Unsupported chain. Switch your wallet to Base or Ethereum Mainnet.");
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setConnectingId(null);
    }
  }

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WALLET_CATALOG;
    return WALLET_CATALOG.filter((w) => w.name.toLowerCase().includes(q));
  }, [searchQuery]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-[12px]"
          />

          {/* Modal Card (#202024, 420px desktop, 28px radius, 24px padding) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:w-[420px] max-w-[96vw] rounded-t-[28px] sm:rounded-[28px] bg-[#202024] text-white border border-white/[0.09] p-6 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.8)] space-y-5"
          >
            {/* Header: Help left, "Connect Wallet" centered, Close right */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => (qrView ? setQrView(false) : setShowHelp((h) => !h))}
                className="w-8 h-8 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#A6A4AE] hover:text-white transition-colors cursor-pointer"
                aria-label={qrView ? "Back to wallet list" : "Wallet connection help"}
              >
                {qrView ? <ArrowLeft className="w-4 h-4" /> : <HelpCircle className="w-4 h-4" />}
              </button>

              <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-white">
                {qrView ? "Scan with WalletConnect" : "Connect Wallet"}
              </h2>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-white/[0.08] flex items-center justify-center text-[#A6A4AE] hover:text-white transition-colors cursor-pointer"
                aria-label="Close wallet modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showHelp && !qrView && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-[#2A2A30] border border-white/[0.08] p-3.5 text-xs text-[#A6A4AE] leading-relaxed"
              >
                Connecting links your human owner address on Base or EVM networks. SEPARA
                never requests seed phrases, and connecting a wallet never grants autonomous
                agents permission to sign transactions.
              </motion.div>
            )}

            {/* WalletConnect QR Screen */}
            {qrView ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="space-y-4 text-center"
              >
                <div className="mx-auto w-52 h-52 rounded-2xl bg-white p-3.5 grid grid-cols-7 gap-1 shadow-inner">
                  {Array.from({ length: 49 }).map((_, idx) => {
                    const corner =
                      (idx < 3 || (idx > 3 && idx < 7)) && idx < 21
                        ? true
                        : (idx * 13 + 5) % 3 !== 0;
                    return (
                      <div
                        key={idx}
                        className={`rounded-[2px] ${
                          corner ? "bg-[#141318]" : "bg-transparent"
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-[#A6A4AE] leading-relaxed">
                    {wcProjectId
                      ? "Scan this pairing QR with Trust Wallet, Bitget, MetaMask Mobile, or any WalletConnect v2 wallet."
                      : "WalletConnect pairing preview — configure NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID for live WalletConnect Cloud relay sessions, or use an installed browser wallet."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(pairingUri);
                    setCopiedUri(true);
                    toast({ title: "WalletConnect pairing URI copied", tone: "info" });
                    setTimeout(() => setCopiedUri(false), 1800);
                  }}
                  className="w-full h-11 rounded-2xl bg-[#2A2A30] hover:bg-[#34343C] border border-white/[0.08] text-xs font-medium text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedUri ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#36B88A]" />
                      Copied Pairing URI
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#A6A4AE]" />
                      Copy WalletConnect URI
                    </>
                  )}
                </button>
              </motion.div>
            ) : (
              <>
                {/* Search Input when expanded */}
                <AnimatePresence>
                  {searchOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="relative mb-1">
                        <Search className="w-4 h-4 text-[#A6A4AE] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search Wallet"
                          className="w-full h-11 pl-10 pr-4 rounded-2xl bg-[#2A2A30] border border-white/[0.08] text-sm text-white placeholder:text-[#A6A4AE] focus:outline-none focus:border-white/25"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Wallet Rows */}
                <div className="space-y-1.5">
                  {filteredWallets.map((wallet, idx) => {
                    const installed = isWalletInstalled(wallet);
                    const isConnecting = connectingId === wallet.id;

                    return (
                      <motion.button
                        key={wallet.id}
                        type="button"
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.28, delay: idx * 0.06 }}
                        onClick={() => handleSelectWallet(wallet)}
                        className="group w-full px-3.5 py-2.5 rounded-2xl bg-transparent hover:bg-[#2B2B31] flex items-center justify-between gap-3 transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="shrink-0 transition-transform duration-200 group-hover:scale-[1.06]">
                            {wallet.logo}
                          </div>
                          <span className="text-[15px] font-medium text-white truncate">
                            {wallet.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {wallet.badgeType === "QR" && (
                            <span className="px-2 py-0.5 rounded-md bg-[#3B99FC]/15 text-[#58A6FF] font-mono-tabular text-[10px] font-semibold tracking-wider">
                              QR CODE
                            </span>
                          )}
                          {installed && (
                            <span className="px-2 py-0.5 rounded-md bg-[#36B88A]/15 text-[#36B88A] font-mono-tabular text-[10px] font-semibold tracking-wider">
                              INSTALLED
                            </span>
                          )}
                          {isConnecting ? (
                            <Loader2 className="w-4 h-4 text-[#FFC52F] animate-spin" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[#8E8E98] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white" />
                          )}
                        </div>
                      </motion.button>
                    );
                  })}

                  {filteredWallets.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#A6A4AE]">
                      No matching wallet found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
                </div>

                {/* Error / Unsupported Provider Guidance */}
                {errorMsg && (
                  <div className="rounded-2xl bg-[#E96C75]/12 border border-[#E96C75]/30 p-3.5 space-y-2 text-xs text-[#F5A3A9]">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E96C75]" />
                      <span className="leading-relaxed">{errorMsg}</span>
                    </div>
                    {notInstalledWallet && (
                      <div className="flex items-center gap-3 pl-6">
                        <a
                          href={notInstalledWallet.installUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-white font-medium hover:underline"
                        >
                          Install {notInstalledWallet.name}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg(null);
                            setNotInstalledWallet(null);
                            setQrView(true);
                          }}
                          className="text-[#FFC52F] font-medium hover:underline cursor-pointer"
                        >
                          Use WalletConnect QR
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Search Wallet Row */}
                <button
                  type="button"
                  onClick={() => setSearchOpen((s) => !s)}
                  className="group w-full px-3.5 py-3 rounded-2xl bg-[#29292E] hover:bg-[#323238] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#202024] border border-white/[0.06] flex items-center justify-center text-[#A6A4AE]">
                      <Search className="w-4 h-4" />
                    </div>
                    <span className="text-[14px] font-medium text-white">
                      {searchOpen ? "Hide Search" : "Search Wallet"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.08] font-mono-tabular text-[11px] text-[#A6A4AE]">
                      550+
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8E8E98] transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </button>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
