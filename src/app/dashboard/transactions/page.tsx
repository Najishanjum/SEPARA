"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Send, Search, Terminal, CheckCircle2, AlertCircle } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { DemoBadge } from "@/components/ui/badges";
import { TransactionTable } from "@/components/dashboard/TransactionTable";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";
import {
  TransactionDetailDrawer,
  type ProposalDetailRecord,
} from "@/components/dashboard/transaction-drawer";

interface WalletOption {
  id: string;
  name: string;
  status: string;
  agent: { name: string };
}

export default function TransactionsPage() {
  const { refreshBadges } = useDashboard();
  const { toast } = useToast();

  const [proposals, setProposals] = useState<ProposalDetailRecord[]>([]);
  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [inspected, setInspected] = useState<ProposalDetailRecord | null>(null);

  const [walletId, setWalletId] = useState("");
  const [amount, setAmount] = useState("15.00");
  const [token, setToken] = useState<"USDC" | "ETH">("USDC");
  const [recipient, setRecipient] = useState(
    "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2"
  );
  const [purpose, setPurpose] = useState("OpenRouter inference batch settlement");
  const [nonce, setNonce] = useState(() => Math.floor(1000 + Math.random() * 8999));
  const [submitting, setSubmitting] = useState(false);
  const [agentResponse, setAgentResponse] = useState<Record<string, unknown> | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [txRes, wRes] = await Promise.all([
        fetch(`/api/transactions?status=${statusFilter}&q=${encodeURIComponent(search)}`),
        fetch("/api/wallets"),
      ]);
      if (txRes.ok) {
        const txJson = await txRes.json();
        setProposals(txJson.proposals || []);
      }
      if (wRes.ok) {
        const wJson = await wRes.json();
        const list = (wJson.wallets || []) as WalletOption[];
        setWallets(list);
        if (list.length > 0 && !walletId) {
          setWalletId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, walletId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setAgentResponse(null);
    try {
      const res = await fetch("/api/agent/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletId,
          amount,
          token,
          recipient,
          purpose,
          nonce: Number(nonce),
        }),
      });
      const data = await res.json();
      setAgentResponse(data);

      if (!res.ok) {
        toast({
          title: "Proposal blocked",
          description: data.error || "Rejected by backend guard.",
          tone: "error",
        });
      } else {
        toast({
          title: `Proposal ${data.status}`,
          description: data.reason,
          tone: data.status === "Rejected" ? "error" : "success",
        });
        setNonce((n) => n + 1);
      }

      await loadData();
      await refreshBadges();
    } catch (err) {
      toast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Network error",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <FadeIn delay={0.08}>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
              PROPOSAL PIPELINE
            </span>
            <DemoBadge label="ERC-4337 SIMULATOR" />
          </div>
        </FadeIn>
        <WordReveal
          text="Transactions & proposals"
          as="h1"
          className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
        />
        <FadeIn delay={0.2}>
          <p className="text-[15.5px] text-[#55545A] max-w-2xl">
            Submit structured agent payment proposals and inspect how the backend policy
            engine routes each request without exposing keys or approval credentials.
          </p>
        </FadeIn>
      </div>

      {/* Proposal Simulator + Isolated Response */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmitProposal}
          className="lg:col-span-7 rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#111111]" strokeWidth={1.8} />
              <h2 className="font-display text-lg font-bold text-[#111111]">
                Submit Agent Proposal
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAmount("15.00");
                  setToken("USDC");
                  setRecipient("0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2");
                  setPurpose("Auto-approved micro API settlement");
                }}
                className="px-3 py-1 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[11px] font-medium text-[#1D855F] hover:bg-[#EFEFF2] cursor-pointer"
              >
                Preset: Auto ($15)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAmount("180.00");
                  setToken("USDC");
                  setRecipient("0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2");
                  setPurpose("High-value GPU lease requiring human sign-off");
                }}
                className="px-3 py-1 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[11px] font-medium text-[#9B6A12] hover:bg-[#EFEFF2] cursor-pointer"
              >
                Preset: Human Auth ($180)
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#55545A]">Target Agent Wallet</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-xs text-[#111111]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-[#55545A]">Amount</label>
                <input
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm font-mono-tabular text-[#111111]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#55545A]">Token</label>
                <select
                  value={token}
                  onChange={(e) => setToken(e.target.value as "USDC" | "ETH")}
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-2 text-xs font-mono-tabular text-[#111111]"
                >
                  <option value="USDC">USDC</option>
                  <option value="ETH">ETH</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-[#55545A]">
                Recipient Address (0x...)
              </label>
              <input
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-xs font-mono-tabular text-[#111111]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#55545A]">Unique Nonce</label>
              <input
                type="number"
                required
                value={nonce}
                onChange={(e) => setNonce(Number(e.target.value))}
                className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-xs font-mono-tabular text-[#111111]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#55545A]">Purpose</label>
            <input
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3 text-sm text-[#111111]"
            />
          </div>

          <ActionButton type="submit" loading={submitting} withArrow>
            <Send className="w-3.5 h-3.5 mr-1.5 inline" />
            Propose Payment
          </ActionButton>
        </form>

        {/* Dark Agent-Isolated Response Panel */}
        <div className="lg:col-span-5 rounded-[24px] bg-[#141318] text-white p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <p className="meta-label text-[#FFC52F]">AGENT-VISIBLE BOUNDARY</p>
            <p className="text-xs text-[#A6A4AE] leading-relaxed">
              Sanitized response returned to the agent runtime. Private keys, approval
              tokens, and policy credentials never cross this boundary.
            </p>
            <div className="rounded-2xl bg-[#1C1B23] border border-white/[0.07] p-4 font-mono-tabular text-xs overflow-x-auto min-h-[175px]">
              <pre className="text-[#FFC52F] whitespace-pre-wrap break-all">
                {agentResponse
                  ? JSON.stringify(agentResponse, null, 2)
                  : JSON.stringify(
                      { amount, token, recipient, purpose, nonce },
                      null,
                      2
                    )}
              </pre>
            </div>
          </div>

          {agentResponse && (
            <div className="rounded-2xl bg-[#25242D] border border-white/[0.07] p-3.5 flex items-start gap-2.5 text-xs">
              {agentResponse.error || agentResponse.status === "Rejected" ? (
                <AlertCircle className="w-4 h-4 text-[#E96C75] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#36B88A] shrink-0 mt-0.5" />
              )}
              <span className="text-[#A6A4AE]">
                {String(agentResponse.reason || agentResponse.error || "")}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Filters & Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "ALL", label: "All" },
              { key: "EXECUTED", label: "Executed" },
              { key: "PENDING_APPROVAL", label: "Pending" },
              { key: "REJECTED", label: "Rejected" },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStatusFilter(f.key);
                  setPage(1);
                }}
                className={`h-9 px-4 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  statusFilter === f.key
                    ? "bg-[#080808] text-white border-[#080808]"
                    : "bg-white text-[#111111] border-[#E8E8EB] hover:bg-[#F8F8F8]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#92929A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by ID, agent, hash..."
              className="h-9 pl-9 pr-4 rounded-full bg-white border border-[#E8E8EB] text-xs text-[#111111] w-full sm:w-64"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-[20px] bg-white animate-pulse" />
        ) : (
          <>
            <TransactionTable
              proposals={proposals.slice((page - 1) * 8, page * 8)}
              animationKey={`${statusFilter}-${search}-${page}`}
              onSelect={(p) => setInspected(p)}
            />
            {proposals.length > 8 && (
              <div className="flex items-center justify-between px-2 text-xs text-[#55545A]">
                <span className="font-mono-tabular">
                  Page {page} of {Math.max(1, Math.ceil(proposals.length / 8))}
                </span>
                <div className="flex gap-2">
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    disabled={page >= Math.ceil(proposals.length / 8)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </ActionButton>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <TransactionDetailDrawer
        proposal={inspected}
        onClose={() => setInspected(null)}
      />
    </div>
  );
}
