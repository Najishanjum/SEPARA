"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { KeyRound, ShieldCheck, Clock } from "lucide-react";
import { formatUsd } from "@/lib/utils";

export function PermissionCardsStack({
  ownerName,
  dailyRemainingUsd,
  dailyLimitUsd,
  pendingCount,
  blockedCount,
}: {
  ownerName: string;
  dailyRemainingUsd: number;
  dailyLimitUsd: number;
  pendingCount: number;
  blockedCount: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <p className="meta-label text-[#A6A4AE]">Wallet Permission Shares</p>
        <Link href="/dashboard/policies" className="text-xs font-medium text-[#FFC52F]">
          Edit policy →
        </Link>
      </div>

      {/* Stacked rounded cards inspired by Reference 1 */}
      <div className="space-y-[-14px]">
        {/* CARD 1 — OWNER SHARE (Yellow) */}
        <motion.div
          whileHover={{ y: -3 }}
          className="relative z-10 rounded-[24px] bg-[#FFC52F] text-[#141318] p-5 pb-8 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center justify-between">
            <span className="meta-label text-[#141318]/75">CARD 01 · OWNER SHARE</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#141318] text-white font-mono-tabular text-[10px] uppercase">
              Ready
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.03em]">
                {ownerName}
              </p>
              <p className="text-xs text-[#141318]/80 mt-0.5">
                Full authority · Policy &amp; Emergency Lock
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#141318]/10 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-[#141318]" strokeWidth={1.8} />
            </div>
          </div>
        </motion.div>

        {/* CARD 2 — GUARDIAN APPROVAL (Violet) */}
        <motion.div
          whileHover={{ y: -3 }}
          className="relative z-20 rounded-[24px] bg-[#6254F4] text-white p-5 pb-8 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center justify-between">
            <span className="meta-label text-white/75">CARD 02 · GUARDIAN APPROVAL</span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white font-mono-tabular text-[10px] uppercase">
              {pendingCount} Waiting
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.03em]">
                SEPARA Approval Gate
              </p>
              <p className="text-xs text-white/85 mt-0.5">
                Independent owner authorization channel
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" strokeWidth={1.8} />
            </div>
          </div>
        </motion.div>

        {/* CARD 3 — AUTOMATIC POLICY (White) */}
        <motion.div
          whileHover={{ y: -3 }}
          className="relative z-30 rounded-[24px] bg-white text-[#111111] p-5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center justify-between">
            <span className="meta-label text-[#92929A]">CARD 03 · AUTOMATIC POLICY</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#36B88A]/15 text-[#1D855F] font-mono-tabular text-[10px] uppercase">
              Enforcing
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.03em]">
                Autonomous Bounds
              </p>
              <p className="text-xs text-[#55545A] mt-0.5 font-mono-tabular">
                {formatUsd(dailyRemainingUsd)} left of {formatUsd(dailyLimitUsd)} daily
              </p>
            </div>
            <div className="text-right">
              <div className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#55545A]">
                <Clock className="w-3.5 h-3.5 text-[#92929A]" strokeWidth={1.8} />
                <span>24h window</span>
              </div>
              <p className="text-[11px] font-mono-tabular text-[#E96C75] mt-0.5">
                {blockedCount} blocked checks
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
