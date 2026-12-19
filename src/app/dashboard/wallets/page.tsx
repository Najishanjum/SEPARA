"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Copy,
  Pause,
  Play,
  Ban,
  Eye,
  Pencil,
  X,
  Cpu,
  ShieldAlert,
  ArrowDownLeft,
} from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge, DemoBadge } from "@/components/ui/badges";
import { OwnerAuthModal, type OwnerAuthResult } from "@/components/ui/owner-auth-modal";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";
import { formatRelativeTime, formatUsd, shortenAddress } from "@/lib/utils";

interface WalletRecord {
  id: string;
  agentId: string;
  name: string;
  description: string;
  address: string;
  network: string;
  chainId: number;
  status: string;
  usdcBalance: number;
  ethBalance: number;
  lockedUsdc: number;
  spentTodayUsd: number;
  dailyRemainingUsd: number;
  lastActivityAt?: string | null;
  createdAt: string;
  agent: {
    id: string;
    name: string;
    description: string;
    framework: string;
    status: string;
  };
  policy?: {
    version: number;
    maxTransactionUsd: number;
    dailyLimitUsd: number;
    autoApproveBelowUsd: number;
    allowedTokensJson: string;
    approvedRecipientsJson: string;
  } | null;
}

export default function AgentWalletsPage() {
  const { user, refreshBadges } = useDashboard();
  const { toast } = useToast();

  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailWallet, setDetailWallet] = useState<WalletRecord | null>(null);
  const [editWallet, setEditWallet] = useState<WalletRecord | null>(null);
  const [authAction, setAuthAction] = useState<{
    wallet: WalletRecord;
    action: "REVOKE" | "RESUME";
  } | null>(null);

  const [creating, setCreating] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAgentName, setFormAgentName] = useState("");
  const [formAgentDesc, setFormAgentDesc] = useState("");
  const [formNetwork, setFormNetwork] = useState<"Base" | "Base Sepolia">("Base");
  const [formTokens, setFormTokens] = useState<("USDC" | "ETH")[]>(["USDC"]);
  const [formDailyLimit, setFormDailyLimit] = useState("500");
  const [formMaxTx, setFormMaxTx] = useState("100");
  const [formAutoApprove, setFormAutoApprove] = useState("10");
  const [formInitialUsdc, setFormInitialUsdc] = useState("0");
  const [formInitialEth, setFormInitialEth] = useState("0");
  const [formRecipients, setFormRecipients] = useState("");

  const [depositWallet, setDepositWallet] = useState<WalletRecord | null>(null);
  const [depositToken, setDepositToken] = useState<"USDC" | "ETH">("USDC");
  const [depositAmount, setDepositAmount] = useState("");
  const [depositing, setDepositing] = useState(false);

  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editNetwork, setEditNetwork] = useState<"Base" | "Base Sepolia">("Base");
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchWallets = useCallback(async () => {
    try {
      const res = await fetch("/api/wallets");
      if (res.ok) {
        const data = await res.json();
        setWallets(data.wallets || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWallets();
  }, [fetchWallets]);

  async function handleCreateWallet(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const recipients = formRecipients
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName,
          description: formDesc,
          agentName: formAgentName,
          agentDescription: formAgentDesc || formDesc,
          network: formNetwork,
          allowedTokens: formTokens,
          initialUsdc: Math.max(0, Number(formInitialUsdc) || 0),
          initialEth: Math.max(0, Number(formInitialEth) || 0),
          dailyLimitUsd: Number(formDailyLimit) || 500,
          maxTransactionUsd: Number(formMaxTx) || 100,
          autoApproveBelowUsd: Number(formAutoApprove) || 10,
          approvedRecipients: recipients,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create wallet.");

      toast({
        title: "Agent Wallet provisioned",
        description: `${formName} created on ${formNetwork} with policy v1.`,
        tone: "success",
      });
      setCreateOpen(false);
      setFormName("");
      setFormDesc("");
      setFormAgentName("");
      setFormAgentDesc("");
      setFormInitialUsdc("0");
      setFormInitialEth("0");
      setFormRecipients("");
      await fetchWallets();
    } catch (err) {
      toast({
        title: "Creation failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "error",
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleDepositFunds(e: React.FormEvent) {
    e.preventDefault();
    if (!depositWallet) return;
    const num = Number(depositAmount);
    if (!num || num <= 0) {
      toast({ title: "Enter a positive deposit amount", tone: "error" });
      return;
    }
    setDepositing(true);
    try {
      const res = await fetch(`/api/wallets/${depositWallet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DEPOSIT",
          token: depositToken,
          amount: num,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deposit failed.");
      toast({
        title: `Added ${num} ${depositToken} to "${depositWallet.name}"`,
        tone: "success",
      });
      setDepositWallet(null);
      setDepositAmount("");
      await fetchWallets();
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

  async function handlePauseWallet(wallet: WalletRecord) {
    const res = await fetch(`/api/wallets/${wallet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PAUSE" }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ title: `Paused "${wallet.name}"`, tone: "info" });
      await fetchWallets();
    } else {
      toast({ title: "Pause failed", description: data.error, tone: "error" });
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editWallet) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/wallets/${editWallet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_SETTINGS",
          name: editName,
          description: editDesc,
          network: editNetwork,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      toast({ title: "Wallet metadata updated", tone: "success" });
      setEditWallet(null);
      await fetchWallets();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "error",
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleOwnerConfirmedAction(auth: OwnerAuthResult) {
    if (!authAction) return;
    const res = await fetch(`/api/wallets/${authAction.wallet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: authAction.action, ...auth }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Action denied.");

    toast({
      title:
        authAction.action === "REVOKE"
          ? `Revoked "${authAction.wallet.name}" permanently`
          : `Resumed "${authAction.wallet.name}"`,
      tone: authAction.action === "REVOKE" ? "info" : "success",
    });
    await fetchWallets();
    await refreshBadges();
  }

  function toggleToken(tok: "USDC" | "ETH") {
    setFormTokens((prev) =>
      prev.includes(tok)
        ? prev.length > 1
          ? prev.filter((t) => t !== tok)
          : prev
        : [...prev, tok]
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <FadeIn delay={0.08}>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                ERC-4337 SMART ACCOUNTS
              </span>
              {user?.email === "demo@separa.security" && (
                <DemoBadge label="SIMULATED ACCOUNTS" />
              )}
            </div>
          </FadeIn>
          <WordReveal
            text="Agent wallets"
            as="h1"
            className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A]">
              Provision scoped execution accounts. Revoked wallets are permanently locked
              from submitting executable payment requests.
            </p>
          </FadeIn>
        </div>

        <ActionButton onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5 inline" />
          Create Agent Wallet
        </ActionButton>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-[20px] bg-white animate-pulse" />
          ))}
        </div>
      ) : wallets.length === 0 ? (
        <div className="rounded-[24px] bg-white border border-[#E8E8EB] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] flex items-center justify-center mx-auto text-[#111111]">
            <Cpu className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-xl font-bold text-[#111111]">
              No agent wallets yet ($0.00 balance)
            </h2>
            <p className="text-xs text-[#55545A] leading-relaxed">
              Your account starts clean at $0.00. Provision your first autonomous agent wallet,
              set its initial USDC/ETH amount and spending caps, and start proposing payments.
            </p>
          </div>
          <ActionButton onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5 inline" />
            Create First Agent Wallet
          </ActionButton>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {wallets.map((w, idx) => {
            const allowedTokens = w.policy
              ? (JSON.parse(w.policy.allowedTokensJson) as string[])
              : [];
            return (
              <motion.div
                key={w.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -3 }}
                className="rounded-[20px] bg-white border border-[#E8E8EB] hover:border-[#D0D0D6] p-6 flex flex-col justify-between gap-5 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[#111111] truncate">
                        {w.name}
                      </h3>
                      <p className="text-xs text-[#55545A] mt-0.5 line-clamp-2">
                        {w.description}
                      </p>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>

                  <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Address</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(w.address);
                          toast({ title: "Wallet address copied", tone: "info" });
                        }}
                        className="font-mono-tabular text-[#111111] inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        {shortenAddress(w.address, 5)}
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Agent</span>
                      <span className="font-medium text-[#111111] inline-flex items-center gap-1">
                        <Cpu className="w-3.5 h-3.5 text-[#55545A]" />
                        {w.agent.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Scope</span>
                      <span className="font-mono-tabular text-[#111111]">
                        {w.network} · {allowedTokens.join(", ")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Balance</span>
                      <span className="font-mono-tabular font-semibold text-[#111111]">
                        {w.usdcBalance.toFixed(2)} USDC · {w.ethBalance.toFixed(4)} ETH
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Daily Remaining</span>
                      <span className="font-mono-tabular font-semibold text-[#1D855F]">
                        {formatUsd(w.dailyRemainingUsd)} /{" "}
                        {formatUsd(w.policy?.dailyLimitUsd ?? 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#92929A]">Last Activity</span>
                      <span className="font-mono-tabular text-[#92929A]">
                        {w.lastActivityAt ? formatRelativeTime(w.lastActivityAt) : "Never"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setDetailWallet(w)}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1 inline" />
                    Details
                  </ActionButton>
                  {w.status !== "REVOKED" && (
                    <ActionButton
                      size="sm"
                      onClick={() => {
                        setDepositWallet(w);
                        setDepositToken("USDC");
                        setDepositAmount("");
                      }}
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 mr-1 inline" />
                      Deposit
                    </ActionButton>
                  )}
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditWallet(w);
                      setEditName(w.name);
                      setEditDesc(w.description);
                      setEditNetwork(
                        w.network === "Base Sepolia" ? "Base Sepolia" : "Base"
                      );
                    }}
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1 inline" />
                    Edit
                  </ActionButton>
                  {w.status === "ACTIVE" && (
                    <ActionButton
                      variant="secondary"
                      size="sm"
                      onClick={() => handlePauseWallet(w)}
                    >
                      <Pause className="w-3.5 h-3.5 mr-1 inline" />
                      Pause
                    </ActionButton>
                  )}
                  {w.status === "PAUSED" && (
                    <ActionButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setAuthAction({ wallet: w, action: "RESUME" })}
                    >
                      <Play className="w-3.5 h-3.5 mr-1 inline" />
                      Resume
                    </ActionButton>
                  )}
                  {w.status !== "REVOKED" && (
                    <ActionButton
                      variant="danger"
                      size="sm"
                      onClick={() => setAuthAction({ wallet: w, action: "REVOKE" })}
                    >
                      <Ban className="w-3.5 h-3.5 mr-1 inline" />
                      Revoke
                    </ActionButton>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Agent Wallet Modal */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreateOpen(false)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] bg-white border border-[#E8E8EB] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E8E8EB]">
                <div>
                  <p className="meta-label text-[#92929A]">NEW BOUNDED SMART ACCOUNT</p>
                  <h2 className="font-display text-xl font-bold text-[#111111]">
                    Create Agent Wallet
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="text-[#92929A] hover:text-[#111111]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateWallet} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">Wallet Name</label>
                    <input
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Vendor Payout Vault"
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">
                      Assigned Agent Name
                    </label>
                    <input
                      required
                      value={formAgentName}
                      onChange={(e) => setFormAgentName(e.target.value)}
                      placeholder="e.g. Billing Agent v1"
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">
                      Agent Description
                    </label>
                    <input
                      required
                      value={formDesc}
                      onChange={(e) => {
                        setFormDesc(e.target.value);
                        setFormAgentDesc(e.target.value);
                      }}
                      placeholder="Settles metered cloud & RPC invoices"
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">Network</label>
                    <select
                      value={formNetwork}
                      onChange={(e) =>
                        setFormNetwork(e.target.value as "Base" | "Base Sepolia")
                      }
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                    >
                      <option value="Base">Base (Chain ID 8453)</option>
                      <option value="Base Sepolia">Base Sepolia (Chain ID 84532)</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">Daily Limit ($)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formDailyLimit}
                      onChange={(e) => setFormDailyLimit(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">Per-Tx Limit ($)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formMaxTx}
                      onChange={(e) => setFormMaxTx(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">
                      Auto-Approve Below ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formAutoApprove}
                      onChange={(e) => setFormAutoApprove(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">
                      Starting USDC Amount (default 0)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formInitialUsdc}
                      onChange={(e) => setFormInitialUsdc(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#55545A]">
                      Starting ETH Amount (default 0)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.0001"
                      value={formInitialEth}
                      onChange={(e) => setFormInitialEth(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">Allowed Tokens</label>
                  <div className="flex gap-2">
                    {(["USDC", "ETH"] as const).map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => toggleToken(tok)}
                        className={`h-9 px-4 rounded-full text-xs font-mono-tabular border cursor-pointer ${
                          formTokens.includes(tok)
                            ? "bg-[#080808] border-[#080808] text-white"
                            : "bg-white border-[#E8E8EB] text-[#55545A]"
                        }`}
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">
                    Recipient Allowlist (optional, comma or newline separated)
                  </label>
                  <textarea
                    rows={2}
                    value={formRecipients}
                    onChange={(e) => setFormRecipients(e.target.value)}
                    placeholder="0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2"
                    className="w-full rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] p-3 text-xs font-mono-tabular text-[#111111]"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <ActionButton
                    type="button"
                    variant="secondary"
                    onClick={() => setCreateOpen(false)}
                  >
                    Cancel
                  </ActionButton>
                  <ActionButton type="submit" loading={creating}>
                    Provision Agent Wallet
                  </ActionButton>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Details Modal */}
      <AnimatePresence>
        {detailWallet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailWallet(null)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-lg rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div>
                  <StatusBadge status={detailWallet.status} />
                  <h3 className="font-display text-xl font-bold text-[#111111] mt-2">
                    {detailWallet.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailWallet(null)}
                  className="text-[#92929A] hover:text-[#111111]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Smart Account</span>
                  <span className="font-mono-tabular text-[#111111]">
                    {shortenAddress(detailWallet.address, 8)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Assigned Agent</span>
                  <span className="text-[#111111] font-medium">
                    {detailWallet.agent.name} ({detailWallet.agent.framework})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Balance</span>
                  <span className="font-mono-tabular text-[#111111]">
                    {detailWallet.usdcBalance.toFixed(2)} USDC ·{" "}
                    {detailWallet.ethBalance.toFixed(4)} ETH
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Policy Version</span>
                  <span className="font-mono-tabular text-[#111111]">
                    v{detailWallet.policy?.version ?? 1}
                  </span>
                </div>
              </div>
              <div className="flex justify-end">
                <ActionButton variant="secondary" onClick={() => setDetailWallet(null)}>
                  Close
                </ActionButton>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Metadata Modal */}
      <AnimatePresence>
        {editWallet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditWallet(null)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-md rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-4 shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-[#111111]">
                Edit Wallet Settings
              </h3>
              <form onSubmit={handleSaveEdit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs text-[#55545A]">Wallet Name</label>
                  <input
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#55545A]">Description</label>
                  <input
                    required
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#55545A]">Target Network</label>
                  <select
                    value={editNetwork}
                    onChange={(e) =>
                      setEditNetwork(e.target.value as "Base" | "Base Sepolia")
                    }
                    className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
                  >
                    <option value="Base">Base</option>
                    <option value="Base Sepolia">Base Sepolia</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <ActionButton
                    type="button"
                    variant="secondary"
                    onClick={() => setEditWallet(null)}
                  >
                    Cancel
                  </ActionButton>
                  <ActionButton type="submit" loading={savingEdit}>
                    Save Settings
                  </ActionButton>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Deposit Funds Modal */}
      <AnimatePresence>
        {depositWallet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDepositWallet(null)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-md rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="meta-label text-[#92929A]">ADD WALLET BALANCE</p>
                  <h3 className="font-display text-xl font-bold text-[#111111]">
                    Deposit to {depositWallet.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDepositWallet(null)}
                  className="text-[#92929A] hover:text-[#111111]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleDepositFunds} className="space-y-4">
                <div className="flex gap-2">
                  {(["USDC", "ETH"] as const).map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => setDepositToken(tok)}
                      className={`flex-1 h-10 rounded-full text-xs font-mono-tabular border cursor-pointer ${
                        depositToken === tok
                          ? "bg-[#080808] border-[#080808] text-white"
                          : "bg-[#F8F8F8] border-[#E8E8EB] text-[#55545A]"
                      }`}
                    >
                      {tok}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">
                    Amount ({depositToken})
                  </label>
                  <input
                    type="number"
                    min="0.0001"
                    step="any"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder={depositToken === "USDC" ? "250.00" : "0.10"}
                    className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm font-mono-tabular text-[#111111]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <ActionButton
                    type="button"
                    variant="secondary"
                    onClick={() => setDepositWallet(null)}
                  >
                    Cancel
                  </ActionButton>
                  <ActionButton type="submit" loading={depositing}>
                    Confirm Deposit
                  </ActionButton>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <OwnerAuthModal
        open={Boolean(authAction)}
        onClose={() => setAuthAction(null)}
        title={
          authAction?.action === "REVOKE"
            ? `Revoke "${authAction.wallet.name}"?`
            : `Resume "${authAction?.wallet.name}"?`
        }
        description={
          authAction?.action === "REVOKE"
            ? "Revoking permanently blocks future payment proposals and disables signer execution for this agent."
            : "Verify owner credentials to restore active proposal capability."
        }
        confirmLabel={
          authAction?.action === "REVOKE" ? "Revoke Permanently" : "Resume Wallet"
        }
        danger={authAction?.action === "REVOKE"}
        userEmail={user?.email}
        hasPasskey={Boolean(user?.webauthnCredentialId)}
        onConfirm={handleOwnerConfirmedAction}
      >
        {authAction?.action === "REVOKE" && (
          <div className="rounded-xl bg-[#E96C75]/12 border border-[#E96C75]/30 p-3 flex items-start gap-2.5 text-xs text-[#C2414B]">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Irreversible action: a revoked wallet cannot be re-activated.</span>
          </div>
        )}
      </OwnerAuthModal>
    </div>
  );
}
