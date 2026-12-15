"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Copy, CheckCircle2, XCircle, ShieldCheck, ExternalLink, Clock } from "lucide-react";
import { StatusBadge, DemoBadge } from "@/components/ui/badges";
import { formatRelativeTime, formatUsd, shortenAddress } from "@/lib/utils";
import { useToast } from "@/components/providers";

export interface ProposalDetailRecord {
  id: string;
  requestId: string;
  nonce: number;
  amount: string;
  amountUsd: number;
  token: string;
  recipient: string;
  contractAddress?: string | null;
  calldataHash: string;
  purpose: string;
  humanIntent?: string | null;
  network: string;
  chainId: number;
  policyVersion: number;
  policyDecision: string;
  policyChecksJson: string;
  reason: string;
  status: string;
  payloadHash: string;
  expiresAt: string;
  createdAt: string;
  wallet?: { name: string; address: string };
  agent?: { name: string };
  approval?: {
    decision: string;
    authMethod: string;
    signatureDigest: string;
    approvedAt: string;
  } | null;
  transaction?: {
    txHash: string;
    isSimulated: boolean;
    signerType: string;
    blockNumber?: number | null;
    gasUsed?: string | null;
    executedAt?: string | null;
  } | null;
}

export function TransactionDetailDrawer({
  proposal,
  onClose,
}: {
  proposal: ProposalDetailRecord | null;
  onClose: () => void;
}) {
  const { toast } = useToast();

  let checks: { rule: string; passed: boolean; detail: string; severity: string }[] = [];
  if (proposal?.policyChecksJson) {
    try {
      checks = JSON.parse(proposal.policyChecksJson);
    } catch {
      checks = [];
    }
  }

  function copyVal(label: string, val: string) {
    navigator.clipboard.writeText(val);
    toast({ title: `${label} copied`, tone: "info" });
  }

  const timelineSteps = proposal
    ? [
        {
          title: "Agent submitted payment proposal",
          detail: `${proposal.agent?.name} · Nonce #${proposal.nonce} (${formatRelativeTime(proposal.createdAt)})`,
          state: "done" as const,
        },
        {
          title: "Backend policy engine evaluated",
          detail: `${proposal.policyDecision.replace(/_/g, " ")} under Policy v${proposal.policyVersion}`,
          state: proposal.policyDecision === "REJECTED" ? ("failed" as const) : ("done" as const),
        },
        {
          title: "Human authorization gate",
          detail: proposal.approval
            ? `${proposal.approval.decision} via ${proposal.approval.authMethod}`
            : proposal.policyDecision === "AUTO_APPROVED"
            ? "Autonomous threshold satisfied"
            : proposal.status === "PENDING_APPROVAL"
            ? "Awaiting independent owner authorization"
            : "Skipped / Blocked",
          state:
            proposal.approval?.decision === "APPROVED" ||
            proposal.policyDecision === "AUTO_APPROVED"
              ? ("done" as const)
              : proposal.status === "PENDING_APPROVAL"
              ? ("pending" as const)
              : ("failed" as const),
        },
        {
          title: "Isolated signer & execution",
          detail: proposal.transaction?.txHash
            ? `Simulated ERC-4337 Tx ${shortenAddress(proposal.transaction.txHash, 6)}`
            : proposal.status === "PENDING_APPROVAL"
            ? "Locked until human approval"
            : "Did not sign (fail-closed)",
          state: proposal.transaction?.txHash
            ? ("done" as const)
            : proposal.status === "PENDING_APPROVAL"
            ? ("pending" as const)
            : ("failed" as const),
        },
      ]
    : [];

  return (
    <AnimatePresence>
      {proposal && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111111]/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl bg-white border-l border-[#E8E8EB] h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
          >
            <div className="flex items-start justify-between pb-4 border-b border-[#E8E8EB]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="meta-label text-[#55545A]">{proposal.requestId}</span>
                  {proposal.transaction?.isSimulated && <DemoBadge label="SIMULATED TX" />}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#111111] tracking-[-0.03em] mt-1">
                  {proposal.amount} {proposal.token}{" "}
                  <span className="text-sm font-normal text-[#55545A]">
                    ({formatUsd(proposal.amountUsd)})
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full text-[#92929A] hover:text-[#111111] hover:bg-[#F8F8F8] cursor-pointer"
                aria-label="Close transaction inspector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={proposal.status} />
              <StatusBadge status={proposal.policyDecision} />
              <span className="px-2.5 py-0.5 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] font-mono-tabular text-[11px] text-[#55545A]">
                Policy v{proposal.policyVersion}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] font-mono-tabular text-[11px] text-[#55545A]">
                Nonce #{proposal.nonce}
              </span>
            </div>

            {/* Vertical Animated Transaction Lifecycle Timeline */}
            <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-3">
              <p className="meta-label text-[#92929A]">Transaction Lifecycle</p>
              <div className="space-y-3 relative pl-5 border-l border-[#E8E8EB] ml-2">
                {timelineSteps.map((step, idx) => (
                  <motion.div
                    key={step.title}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 + idx * 0.08 }}
                    className="relative"
                  >
                    <span
                      className={`absolute -left-[25px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        step.state === "done"
                          ? "bg-[#36B88A]"
                          : step.state === "pending"
                          ? "bg-[#F2B84B]"
                          : "bg-[#E96C75]"
                      }`}
                    />
                    <p className="text-xs font-semibold text-[#111111]">{step.title}</p>
                    <p className="text-[11px] text-[#55545A] mt-0.5">{step.detail}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-3 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-[#92929A]">Agent</span>
                <span className="text-[#111111] font-semibold">{proposal.agent?.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#92929A]">Source Wallet</span>
                <span className="text-[#111111] font-mono-tabular">
                  {proposal.wallet?.name} ({shortenAddress(proposal.wallet?.address, 4)})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#92929A]">Recipient</span>
                <button
                  type="button"
                  onClick={() => copyVal("Recipient", proposal.recipient)}
                  className="text-[#111111] font-mono-tabular inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  {shortenAddress(proposal.recipient, 6)}
                  <Copy className="w-3 h-3" />
                </button>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#92929A]">Network / Chain ID</span>
                <span className="text-[#111111] font-mono-tabular">
                  {proposal.network} ({proposal.chainId})
                </span>
              </div>
              <div className="pt-2 border-t border-[#E8E8EB]">
                <span className="text-[#92929A] block mb-1">Declared Purpose</span>
                <p className="text-[#111111] leading-relaxed">{proposal.purpose}</p>
              </div>
              <div className="flex justify-between gap-4 pt-1 text-[11px] text-[#92929A]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Created
                </span>
                <span className="font-mono-tabular">
                  {new Date(proposal.createdAt).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Cryptographic Binding Section */}
            <div className="rounded-2xl bg-[#141318] text-white p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FFC52F]" />
                <span className="meta-label text-[#FFC52F]">Cryptographic Payload Binding</span>
              </div>
              <div className="space-y-1.5 text-[11px] font-mono-tabular">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A6A4AE]">Payload SHA-256</span>
                  <button
                    type="button"
                    onClick={() => copyVal("Payload Hash", proposal.payloadHash)}
                    className="text-white hover:text-[#FFC52F] truncate max-w-[260px] cursor-pointer"
                  >
                    {proposal.payloadHash}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A6A4AE]">Calldata Hash</span>
                  <span className="text-[#A6A4AE] truncate max-w-[260px]">
                    {proposal.calldataHash}
                  </span>
                </div>
                {proposal.approval && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A6A4AE]">
                      Approval HMAC ({proposal.approval.authMethod})
                    </span>
                    <span className="text-[#36B88A] truncate max-w-[240px]">
                      {proposal.approval.signatureDigest}
                    </span>
                  </div>
                )}
                {proposal.transaction?.txHash && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[#A6A4AE]">Simulated Base TxHash</span>
                    <a
                      href={`https://basescan.org/tx/${proposal.transaction.txHash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#FFC52F] inline-flex items-center gap-1 hover:underline truncate max-w-[240px]"
                    >
                      {shortenAddress(proposal.transaction.txHash, 8)}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Policy Engine Checks */}
            <div className="space-y-2.5">
              <p className="meta-label text-[#92929A]">Policy Engine Evaluation</p>
              <div className="space-y-2">
                {checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 py-2.5 flex items-start gap-2.5"
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#36B88A] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#E96C75] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-mono-tabular text-[11px] font-semibold text-[#111111]">
                        {chk.rule}
                      </p>
                      <p className="text-xs text-[#55545A] mt-0.5">{chk.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
