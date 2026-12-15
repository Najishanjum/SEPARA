"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Shield, Lock, Plus, X, History } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge } from "@/components/ui/badges";
import { OwnerAuthModal, type OwnerAuthResult } from "@/components/ui/owner-auth-modal";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";
import { formatRelativeTime, formatUsd } from "@/lib/utils";

interface PolicyVersionRecord {
  id: string;
  version: number;
  previousConfigJson: string;
  newConfigJson: string;
  changeSummary: string;
  updatedByEmail: string;
  authMethod: string;
  createdAt: string;
}

interface WalletPolicyRecord {
  id: string;
  name: string;
  address: string;
  status: string;
  agent: { name: string };
  policy: {
    id: string;
    version: number;
    maxTransactionUsd: number;
    dailyLimitUsd: number;
    weeklyLimitUsd: number;
    autoApproveBelowUsd: number;
    humanApprovalAboveUsd: number;
    allowedTokensJson: string;
    approvedRecipientsJson: string;
    blockedRecipientsJson: string;
    approvedContractsJson: string;
    blockUnlistedRecipients: boolean;
    operatingHoursEnabled: boolean;
    allowedHoursStart: number;
    allowedHoursEnd: number;
    emergencyLock: boolean;
    versions: PolicyVersionRecord[];
  } | null;
}

export default function PoliciesPage() {
  const { user } = useDashboard();
  const { toast } = useToast();

  const [wallets, setWallets] = useState<WalletPolicyRecord[]>([]);
  const [selectedWalletId, setSelectedWalletId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [maxTx, setMaxTx] = useState(100);
  const [dailyLimit, setDailyLimit] = useState(500);
  const [weeklyLimit, setWeeklyLimit] = useState(2500);
  const [autoApproveBelow, setAutoApproveBelow] = useState(10);
  const [allowedTokens, setAllowedTokens] = useState<("USDC" | "ETH")[]>(["USDC"]);
  const [approvedRecipients, setApprovedRecipients] = useState<string[]>([]);
  const [blockedRecipients, setBlockedRecipients] = useState<string[]>([]);
  const [approvedContracts, setApprovedContracts] = useState<string[]>([]);
  const [blockUnlisted, setBlockUnlisted] = useState(true);
  const [operatingHoursEnabled, setOperatingHoursEnabled] = useState(false);
  const [hoursStart, setHoursStart] = useState(6);
  const [hoursEnd, setHoursEnd] = useState(22);
  const [emergencyLock, setEmergencyLock] = useState(false);
  const [changeNote, setChangeNote] = useState("");

  const [newApproved, setNewApproved] = useState("");
  const [newBlocked, setNewBlocked] = useState("");
  const [newContract, setNewContract] = useState("");

  const syncFormFromWallet = useCallback((w: WalletPolicyRecord) => {
    if (!w.policy) return;
    setMaxTx(w.policy.maxTransactionUsd);
    setDailyLimit(w.policy.dailyLimitUsd);
    setWeeklyLimit(w.policy.weeklyLimitUsd);
    setAutoApproveBelow(w.policy.autoApproveBelowUsd);
    setAllowedTokens(JSON.parse(w.policy.allowedTokensJson));
    setApprovedRecipients(JSON.parse(w.policy.approvedRecipientsJson));
    setBlockedRecipients(JSON.parse(w.policy.blockedRecipientsJson));
    setApprovedContracts(JSON.parse(w.policy.approvedContractsJson));
    setBlockUnlisted(w.policy.blockUnlistedRecipients);
    setOperatingHoursEnabled(w.policy.operatingHoursEnabled);
    setHoursStart(w.policy.allowedHoursStart);
    setHoursEnd(w.policy.allowedHoursEnd);
    setEmergencyLock(w.policy.emergencyLock);
    setChangeNote("");
  }, []);

  const loadPolicies = useCallback(async () => {
    try {
      const res = await fetch("/api/policies");
      if (res.ok) {
        const data = await res.json();
        const list = (data.wallets || []) as WalletPolicyRecord[];
        setWallets(list);
        if (list.length > 0) {
          const target = list.find((w) => w.id === selectedWalletId) ?? list[0];
          setSelectedWalletId(target.id);
          syncFormFromWallet(target);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedWalletId, syncFormFromWallet]);

  useEffect(() => {
    void loadPolicies();
  }, [loadPolicies]);

  const activeWallet = useMemo(
    () => wallets.find((w) => w.id === selectedWalletId) ?? wallets[0],
    [wallets, selectedWalletId]
  );

  function handleSelectWallet(id: string) {
    setSelectedWalletId(id);
    const found = wallets.find((w) => w.id === id);
    if (found) syncFormFromWallet(found);
  }

  function addAddress(
    val: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    clearInput: () => void
  ) {
    const clean = val.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(clean)) {
      toast({
        title: "Invalid EVM address",
        description: "Must be a 42-character 0x hex address.",
        tone: "error",
      });
      return;
    }
    if (!list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setter([...list, clean]);
    }
    clearInput();
  }

  async function handleConfirmSave(auth: OwnerAuthResult) {
    if (!activeWallet) return;
    const res = await fetch(`/api/policies/${activeWallet.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        maxTransactionUsd: Number(maxTx),
        dailyLimitUsd: Number(dailyLimit),
        weeklyLimitUsd: Number(weeklyLimit),
        autoApproveBelowUsd: Number(autoApproveBelow),
        humanApprovalAboveUsd: Number(autoApproveBelow),
        allowedTokens,
        approvedRecipients,
        blockedRecipients,
        approvedContracts,
        blockUnlistedRecipients: blockUnlisted,
        operatingHoursEnabled,
        allowedHoursStart: Number(hoursStart),
        allowedHoursEnd: Number(hoursEnd),
        emergencyLock,
        changeSummary: changeNote || undefined,
        ...auth,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Policy update rejected.");

    toast({
      title: `Policy updated to v${data.version}`,
      description: `Independent owner authentication verified for ${activeWallet.name}.`,
      tone: "success",
    });
    await loadPolicies();
  }

  if (loading) {
    return <div className="h-96 rounded-[24px] bg-white animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <FadeIn delay={0.1}>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
              <span className="w-2 h-2 rounded-full bg-[#36B88A]" />
              POLICY STATUS · {emergencyLock ? "LOCKED" : "PROTECTED"}
            </div>
          </FadeIn>

          <WordReveal
            text="Control what your agent can do."
            as="h1"
            className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />

          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A]">
              Every permission is defined by you. Your agent cannot modify its own authority.
            </p>
          </FadeIn>
        </div>

        {wallets.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedWalletId}
              onChange={(e) => handleSelectWallet(e.target.value)}
              aria-label="Select wallet policy"
              className="h-[46px] rounded-full bg-white border border-[#E8E8EB] px-4 text-sm font-medium text-[#111111] focus:outline-none focus:border-[#080808]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} (v{w.policy?.version ?? 1})
                </option>
              ))}
            </select>
            <ActionButton onClick={() => setAuthModalOpen(true)}>
              Save changes
            </ActionButton>
          </div>
        )}
      </div>

      {activeWallet?.policy && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Transaction, Daily, Weekly & Auto-Approval */}
            <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#111111] tracking-[-0.03em]">
                Transaction &amp; Daily Spending Limits
              </h2>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">
                    Transaction limit ($)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={maxTx}
                    onChange={(e) => setMaxTx(Number(e.target.value))}
                    className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm font-mono-tabular text-[#111111]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">
                    Daily spending limit ($)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(Number(e.target.value))}
                    className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm font-mono-tabular text-[#111111]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#55545A]">
                    Weekly limit ($)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={weeklyLimit}
                    onChange={(e) => setWeeklyLimit(Number(e.target.value))}
                    className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm font-mono-tabular text-[#111111]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#55545A]">
                    Auto-approval threshold (human authorization required above)
                  </span>
                  <span className="font-mono-tabular text-sm font-semibold text-[#111111]">
                    {formatUsd(autoApproveBelow)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(100, maxTx)}
                  step={5}
                  value={autoApproveBelow}
                  onChange={(e) => setAutoApproveBelow(Number(e.target.value))}
                  className="w-full accent-[#080808] cursor-pointer"
                />
              </div>
            </div>

            {/* Approved / Blocked Recipients & Allowed Contracts */}
            <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#111111] tracking-[-0.03em]">
                  Recipients &amp; Allowed Contracts
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#55545A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blockUnlisted}
                    onChange={(e) => setBlockUnlisted(e.target.checked)}
                    className="accent-[#080808]"
                  />
                  Block unlisted recipients
                </label>
              </div>

              <div className="space-y-2">
                <label className="meta-label text-[#1D855F]">Approved recipients</label>
                <div className="flex gap-2">
                  <input
                    value={newApproved}
                    onChange={(e) => setNewApproved(e.target.value)}
                    placeholder="0x..."
                    className="flex-1 h-10 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] px-4 text-xs font-mono-tabular text-[#111111]"
                  />
                  <ActionButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      addAddress(newApproved, approvedRecipients, setApprovedRecipients, () =>
                        setNewApproved("")
                      )
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1 inline" />
                    Add
                  </ActionButton>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {approvedRecipients.map((addr) => (
                    <span
                      key={addr}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#36B88A]/12 border border-[#36B88A]/30 font-mono-tabular text-[11px] text-[#1D855F]"
                    >
                      {addr.slice(0, 8)}...{addr.slice(-6)}
                      <button
                        type="button"
                        onClick={() =>
                          setApprovedRecipients(approvedRecipients.filter((x) => x !== addr))
                        }
                        className="hover:text-[#111111] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="meta-label text-[#C2414B]">Blocked recipients</label>
                <div className="flex gap-2">
                  <input
                    value={newBlocked}
                    onChange={(e) => setNewBlocked(e.target.value)}
                    placeholder="0x..."
                    className="flex-1 h-10 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] px-4 text-xs font-mono-tabular text-[#111111]"
                  />
                  <ActionButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      addAddress(newBlocked, blockedRecipients, setBlockedRecipients, () =>
                        setNewBlocked("")
                      )
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1 inline" />
                    Block
                  </ActionButton>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {blockedRecipients.map((addr) => (
                    <span
                      key={addr}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E96C75]/12 border border-[#E96C75]/30 font-mono-tabular text-[11px] text-[#C2414B]"
                    >
                      {addr.slice(0, 8)}...{addr.slice(-6)}
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedRecipients(blockedRecipients.filter((x) => x !== addr))
                        }
                        className="hover:text-[#111111] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="meta-label text-[#5243E8]">Allowed contracts</label>
                <div className="flex gap-2">
                  <input
                    value={newContract}
                    onChange={(e) => setNewContract(e.target.value)}
                    placeholder="0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"
                    className="flex-1 h-10 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] px-4 text-xs font-mono-tabular text-[#111111]"
                  />
                  <ActionButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      addAddress(newContract, approvedContracts, setApprovedContracts, () =>
                        setNewContract("")
                      )
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1 inline" />
                    Add
                  </ActionButton>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {approvedContracts.map((addr) => (
                    <span
                      key={addr}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6254F4]/10 border border-[#6254F4]/25 font-mono-tabular text-[11px] text-[#5243E8]"
                    >
                      {addr.slice(0, 8)}...{addr.slice(-6)}
                      <button
                        type="button"
                        onClick={() =>
                          setApprovedContracts(approvedContracts.filter((x) => x !== addr))
                        }
                        className="hover:text-[#111111] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Operating Hours, Tokens & Emergency Lock */}
            <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#111111] tracking-[-0.03em]">
                Tokens, Operating Hours &amp; Lock
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#55545A]">Allowed tokens</label>
                  <div className="flex gap-2">
                    {(["USDC", "ETH"] as const).map((tok) => {
                      const active = allowedTokens.includes(tok);
                      return (
                        <button
                          key={tok}
                          type="button"
                          onClick={() =>
                            setAllowedTokens((prev) =>
                              prev.includes(tok)
                                ? prev.length > 1
                                  ? prev.filter((t) => t !== tok)
                                  : prev
                                : [...prev, tok]
                            )
                          }
                          className={`h-9 px-4 rounded-full border text-xs font-mono-tabular cursor-pointer transition-colors ${
                            active
                              ? "bg-[#080808] border-[#080808] text-white"
                              : "bg-white border-[#E8E8EB] text-[#55545A]"
                          }`}
                        >
                          {tok}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#55545A]">
                    Wallet Emergency Lock
                  </label>
                  <button
                    type="button"
                    onClick={() => setEmergencyLock((v) => !v)}
                    className={`w-full h-10 px-4 rounded-full border text-xs font-medium flex items-center justify-between cursor-pointer ${
                      emergencyLock
                        ? "bg-[#E96C75]/12 border-[#E96C75]/35 text-[#C2414B]"
                        : "bg-[#F8F8F8] border-[#E8E8EB] text-[#111111]"
                    }`}
                  >
                    <span>{emergencyLock ? "LOCKED — Halting Spend" : "Protected (Active)"}</span>
                    <Lock className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#111111]">
                    Enforce operating hours (UTC)
                  </span>
                  <input
                    type="checkbox"
                    checked={operatingHoursEnabled}
                    onChange={(e) => setOperatingHoursEnabled(e.target.checked)}
                    className="accent-[#080808]"
                  />
                </label>

                {operatingHoursEnabled && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#55545A]">Start Hour (0-23 UTC)</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={hoursStart}
                        onChange={(e) => setHoursStart(Number(e.target.value))}
                        className="w-full h-9 rounded-xl bg-white border border-[#E8E8EB] px-3 text-xs font-mono-tabular text-[#111111]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#55545A]">End Hour (0-23 UTC)</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={hoursEnd}
                        onChange={(e) => setHoursEnd(Number(e.target.value))}
                        className="w-full h-9 rounded-xl bg-white border border-[#E8E8EB] px-3 text-xs font-mono-tabular text-[#111111]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#55545A]">
                  Change summary (recorded in version history)
                </label>
                <input
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="e.g. Tighten per-tx limit prior to batch cycle"
                  className="w-full h-10 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-xs text-[#111111]"
                />
              </div>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-[24px] bg-[#080808] text-white p-6 space-y-5 shadow-[0_24px_50px_-20px_rgba(8,8,8,0.45)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#FFC52F]" />
                  <span className="meta-label text-white/75">POLICY SUMMARY</span>
                </div>
                <span className="font-mono-tabular text-xs text-white/60">
                  v{activeWallet.policy.version}
                </span>
              </div>

              <div className="space-y-3 text-xs border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <span className="text-white/65">Maximum transaction</span>
                  <span className="font-mono-tabular font-semibold">{formatUsd(maxTx)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Daily limit</span>
                  <span className="font-mono-tabular font-semibold">{formatUsd(dailyLimit)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Weekly limit</span>
                  <span className="font-mono-tabular font-semibold">{formatUsd(weeklyLimit)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Auto-approval</span>
                  <span className="font-mono-tabular text-[#36B88A]">
                    Below {formatUsd(autoApproveBelow)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Human approval</span>
                  <span className="font-mono-tabular text-[#FFC52F]">
                    Above {formatUsd(autoApproveBelow)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Unlisted recipients</span>
                  <span className="font-mono-tabular">
                    {blockUnlisted ? "Blocked" : "Human Review"}
                  </span>
                </div>
              </div>

              <ActionButton
                variant="wallet"
                className="w-full"
                onClick={() => setAuthModalOpen(true)}
              >
                Save changes
              </ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Version History Table */}
      {activeWallet?.policy && (
        <div className="rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8E8EB] flex items-center gap-2">
            <History className="w-4 h-4 text-[#55545A]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Version history — {activeWallet.name}
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#E8E8EB]">
                  <th className="py-3.5 px-6 meta-label text-[#92929A]">Version</th>
                  <th className="py-3.5 px-4 meta-label text-[#92929A]">Summary</th>
                  <th className="py-3.5 px-4 meta-label text-[#92929A]">Auth Channel</th>
                  <th className="py-3.5 px-4 meta-label text-[#92929A]">Updated By</th>
                  <th className="py-3.5 px-6 meta-label text-[#92929A] text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8EB]">
                {activeWallet.policy.versions.map((ver) => (
                  <tr key={ver.id} className="hover:bg-[#F8F8F8]/60">
                    <td className="py-4 px-6 font-mono-tabular text-xs font-semibold text-[#111111]">
                      v{ver.version}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#111111] max-w-md">
                      {ver.changeSummary}
                    </td>
                    <td className="py-4 px-4">
                      <StatusBadge status={ver.authMethod} />
                    </td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#55545A]">
                      {ver.updatedByEmail}
                    </td>
                    <td className="py-4 px-6 font-mono-tabular text-xs text-[#92929A] text-right">
                      {formatRelativeTime(ver.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OwnerAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title={`Commit Policy v${(activeWallet?.policy?.version ?? 0) + 1}`}
        description={`Verify independent owner credentials to update spending rules for "${activeWallet?.name}".`}
        confirmLabel="Verify & Save Policy"
        userEmail={user?.email}
        hasPasskey={Boolean(user?.webauthnCredentialId)}
        onConfirm={handleConfirmSave}
      />
    </div>
  );
}
