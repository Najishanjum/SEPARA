"use client";

import React from "react";
import { AnimatePresence } from "framer-motion";
import { StatusBadge } from "@/components/ui/badges";
import { AnimatedTransactionRow } from "@/components/motion/AnimatedRows";
import { formatRelativeTime, formatUsd, shortenAddress } from "@/lib/utils";
import type { ProposalDetailRecord } from "@/components/dashboard/transaction-drawer";

export function TransactionTable({
  proposals,
  onSelect,
  animationKey = "default",
}: {
  proposals: ProposalDetailRecord[];
  onSelect: (proposal: ProposalDetailRecord) => void;
  animationKey?: string | number;
}) {
  return (
    <div className="rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-[#E8E8EB]">
              <th className="py-4 px-6 meta-label text-[#92929A]">Transaction ID</th>
              <th className="py-4 px-4 meta-label text-[#92929A]">Recipient</th>
              <th className="py-4 px-4 meta-label text-[#92929A]">Token</th>
              <th className="py-4 px-4 meta-label text-[#92929A]">Amount</th>
              <th className="py-4 px-4 meta-label text-[#92929A]">Status</th>
              <th className="py-4 px-6 meta-label text-[#92929A] text-right">
                Timestamp
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E8EB]">
            <AnimatePresence mode="popLayout">
              {proposals.length === 0 ? (
                <tr key="empty">
                  <td colSpan={6} className="py-10 text-center text-sm text-[#92929A]">
                    No transactions match your current filter.
                  </td>
                </tr>
              ) : (
                proposals.map((item, idx) => (
                  <AnimatedTransactionRow
                    key={`${animationKey}-${item.id}`}
                    index={idx}
                    onClick={() => onSelect(item)}
                    className="hover:bg-[#F8F8F8] transition-colors cursor-pointer"
                  >
                    <td className="py-4 px-6">
                      <div className="font-mono-tabular text-xs font-medium text-[#111111]">
                        {item.requestId}
                      </div>
                      <div className="text-xs text-[#92929A]">{item.agent?.name}</div>
                    </td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#55545A]">
                      {shortenAddress(item.recipient, 6)}
                    </td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#111111]">
                      {item.token}
                    </td>
                    <td className="py-4 px-4 font-mono-tabular text-sm font-medium text-[#111111]">
                      {item.amount}{" "}
                      <span className="text-xs font-normal text-[#92929A]">
                        ({formatUsd(item.amountUsd)})
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-4 px-6 font-mono-tabular text-xs text-[#92929A] text-right">
                      {formatRelativeTime(item.createdAt)}
                    </td>
                  </AnimatedTransactionRow>
                ))
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}
