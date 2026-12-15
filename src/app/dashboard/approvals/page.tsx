"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, ShieldCheck, CheckCircle2, Eye } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge, DemoBadge } from "@/components/ui/badges";
import { PaymentApprovalFlow } from "@/components/wallet/PaymentApproval";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { formatRelativeTime, formatUsd, shortenAddress } from "@/lib/utils";
import {
  TransactionDetailDrawer,
  type ProposalDetailRecord,
} from "@/components/dashboard/transaction-drawer";

export default function ApprovalsPage() {
  const { user, refreshBadges } = useDashboard();
  const [pending, setPending] = useState<ProposalDetailRecord[]>([]);
  const [history, setHistory] = useState<ProposalDetailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewProposal, setReviewProposal] = useState<ProposalDetailRecord | null>(null);
  const [inspected, setInspected] = useState<ProposalDetailRecord | null>(null);

  const loadApprovals = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals");
      if (res.ok) {
        const data = await res.json();
        setPending(data.pending || []);
        setHistory(data.history || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApprovals();
  }, [loadApprovals]);

  return (
    <div className="space-y-8">
      {/* Header (Adapts cleanly to dark mobile wallet canvas vs light desktop) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <FadeIn delay={0.08}>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#25242D] lg:bg-white border border-white/10 lg:border-[#E8E8EB] meta-label text-[#A6A4AE] lg:text-[#55545A]">
              <span className="w-2 h-2 rounded-full bg-[#FFC52F] lg:bg-[#F2B84B]" />
              ISOLATED AUTHORIZATION CHANNEL
            </div>
          </FadeIn>

          <WordReveal
            text="Pending approvals"
            as="h1"
            className="font-display font-extrabold text-[38px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-white lg:text-[#111111]"
          />

          <FadeIn delay={0.2}>
            <p className="text-[15px] text-[#A6A4AE] lg:text-[#55545A] max-w-2xl">
              Review exact transaction payloads and bind your owner authorization
              cryptographically. Agents cannot access or forge approval signatures.
            </p>
          </FadeIn>
        </div>

        <DemoBadge label="CRYPTOGRAPHICALLY BOUND" />
      </div>

      {/* Pending Queue */}
      {loading ? (
        <div className="h-56 rounded-[24px] bg-[#1C1B23] lg:bg-white animate-pulse" />
      ) : pending.length === 0 ? (
        <div className="rounded-[24px] bg-[#1C1B23] lg:bg-white border border-white/[0.08] lg:border-[#E8E8EB] p-12 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#36B88A] mx-auto" />
          <p className="font-display text-xl font-bold text-white lg:text-[#111111]">
            All approvals resolved
          </p>
          <p className="text-sm text-[#A6A4AE] lg:text-[#55545A]">
            Propose a high-value payment from Transactions to review it here.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {pending.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              whileHover={{ y: -3 }}
              className="rounded-[24px] bg-[#1C1B23] lg:bg-white border border-white/[0.08] lg:border-[#E8E8EB] p-6 flex flex-col justify-between gap-5 shadow-[0_12px_36px_-18px_rgba(17,17,17,0.12)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={item.status} />
                  <span className="font-mono-tabular text-[11px] text-[#A6A4AE] lg:text-[#92929A] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#A6A4AE] lg:text-[#55545A]">
                    {item.agent?.name}
                  </p>
                  <p className="font-mono-tabular text-[30px] font-semibold text-white lg:text-[#111111] tracking-[-0.03em] mt-1">
                    {item.amount} {item.token}
                  </p>
                  <p className="font-mono-tabular text-xs text-[#FFC52F] lg:text-[#55545A]">
                    {formatUsd(item.amountUsd)} · {item.network}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#25242D] lg:bg-[#F8F8F8] border border-white/[0.07] lg:border-[#E8E8EB] p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#A6A4AE] lg:text-[#92929A]">Recipient</span>
                    <span className="font-mono-tabular text-white lg:text-[#111111]">
                      {shortenAddress(item.recipient, 5)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A6A4AE] lg:text-[#92929A]">Policy</span>
                    <span className="font-mono-tabular text-[#FFC52F] lg:text-[#9B6A12]">
                      v{item.policyVersion} · Human Required
                    </span>
                  </div>
                  <p className="text-[#A6A4AE] lg:text-[#55545A] pt-1 border-t border-white/[0.06] lg:border-[#E8E8EB] line-clamp-2">
                    {item.purpose}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ActionButton
                  size="sm"
                  className="flex-1 bg-[#FFC52F] text-[#141318] hover:bg-[#ffd054] lg:bg-[#080808] lg:text-white lg:hover:bg-[#282828]"
                  onClick={() => setReviewProposal(item)}
                >
                  Review &amp; Approve
                </ActionButton>
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setInspected(item)}
                >
                  <Eye className="w-4 h-4" />
                </ActionButton>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Completed Decisions Table */}
      {history.length > 0 && (
        <div className="rounded-[20px] bg-[#1C1B23] lg:bg-white border border-white/[0.08] lg:border-[#E8E8EB] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08] lg:border-[#E8E8EB] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#36B88A]" />
            <h2 className="font-display text-lg font-bold text-white lg:text-[#111111]">
              Completed authorization decisions
            </h2>
          </div>
          <div className="divide-y divide-white/[0.06] lg:divide-[#E8E8EB]">
            {history.slice(0, 8).map((item) => (
              <div
                key={item.id}
                onClick={() => setInspected(item)}
                className="px-6 py-4 hover:bg-white/[0.04] lg:hover:bg-[#F8F8F8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={item.status} />
                  <span className="font-mono-tabular text-xs font-medium text-white lg:text-[#111111]">
                    {item.requestId}
                  </span>
                  <span className="text-xs text-[#A6A4AE] lg:text-[#55545A]">
                    {item.amount} {item.token} ({formatUsd(item.amountUsd)}) — {item.purpose}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] text-[#36B88A]">
                  {item.approval
                    ? `Bound: ${shortenAddress(item.approval.signatureDigest, 5)}`
                    : item.policyDecision}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dark Mobile-Wallet 3-Screen Review Modal */}
      <AnimatePresence>
        {reviewProposal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReviewProposal(null)}
              className="fixed inset-0 bg-[#111111]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-md"
            >
              <PaymentApprovalFlow
                proposal={reviewProposal}
                userEmail={user?.email}
                hasPasskey={Boolean(user?.webauthnCredentialId)}
                onClose={() => setReviewProposal(null)}
                onCompleted={async () => {
                  await loadApprovals();
                  await refreshBadges();
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <TransactionDetailDrawer
        proposal={inspected}
        onClose={() => setInspected(null)}
      />
    </div>
  );
}
