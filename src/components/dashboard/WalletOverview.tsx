"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Copy, ArrowDownLeft, ArrowUpRight, Activity, Sliders, ShieldCheck } from "lucide-react";
import { ActionButton } from "@/components/ui/buttons";
import { DemoBadge } from "@/components/ui/badges";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { formatUsd, shortenAddress } from "@/lib/utils";
import { useToast } from "@/components/providers";

export interface WalletOverviewProps {
  walletName?: string;
  network?: string;
  address: string;
  totalUsdcEquivalent: number;
  totalBalanceUsd: number;
  availableBalanceUsd: number;
  lockedBalanceUsd: number;
  dailyLimitUsd: number;
  dailyRemainingUsd: number;
  isDemo?: boolean;
  replayKey?: string | number;
  onDepositClick: () => void;
}

export function WalletOverview({
  walletName = "Main Agent Treasury",
  network = "Base",
  address,
  totalBalanceUsd,
  availableBalanceUsd,
  lockedBalanceUsd,
  dailyLimitUsd,
  dailyRemainingUsd,
  isDemo = false,
  replayKey,
  onDepositClick,
}: WalletOverviewProps) {
  const { toast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  function copyAddress() {
    navigator.clipboard.writeText(address);
    toast({ title: "Treasury address copied", tone: "info" });
  }

  const allowancePercent =
    dailyLimitUsd > 0 ? Math.min(100, Math.round((dailyRemainingUsd / dailyLimitUsd) * 100)) : 0;

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="rounded-[24px] bg-white border border-[#E8E8EB] p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Step 2: Black Treasury Card slides in from the left */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="lg:col-span-5 rounded-[20px] bg-[#141318] text-white p-6 flex flex-col justify-between gap-6"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="meta-label text-[#A6A4AE]">{network} · ERC-4337</span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.03em] text-white mt-1">
              {walletName}
            </h2>
          </div>

          {/* Step 4: Protected badge appears */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: 0.3 }}
            className="flex items-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#36B88A]/15 border border-[#36B88A]/30 text-[#36B88A] font-mono-tabular text-[10px]">
              <ShieldCheck className="w-3 h-3" />
              PROTECTED
            </span>
            {isDemo && <DemoBadge label="DEMO" dark />}
          </motion.div>
        </div>

        {/* Step 3: Balance counts upward */}
        <div>
          <p className="meta-label text-[#A6A4AE]">Treasury Balance</p>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] text-white leading-none">
              <AnimatedNumber
                value={totalBalanceUsd}
                decimals={2}
                replayKey={replayKey}
                duration={1550}
              />
            </span>
            <span className="font-mono-tabular text-sm font-medium text-[#FFC52F]">
              USDC
            </span>
          </div>
          <p className="text-xs text-[#A6A4AE] mt-2">
            Protected by permission-separated policy &amp; owner authorization.
          </p>
        </div>

        {/* Step 5 & 6: Wallet address fades in + Copy button enters */}
        <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
          <motion.span
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.36 }}
            className="font-mono-tabular text-xs text-[#A6A4AE]"
          >
            {shortenAddress(address, 6)}
          </motion.span>
          <motion.button
            type="button"
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.44 }}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={copyAddress}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25242D] hover:bg-[#302F38] text-xs font-medium text-white transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#FFC52F]" strokeWidth={1.8} />
            Copy address
          </motion.button>
        </div>
      </motion.div>

      {/* Right Light Metrics & Pill Action Buttons */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-1">
        {/* Step 7: Available & Locked balance cards appear from the right */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="grid sm:grid-cols-2 gap-4"
        >
          <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4">
            <p className="meta-label text-[#92929A]">Available Balance</p>
            <p className="text-2xl font-semibold text-[#111111] mt-1.5">
              <AnimatedNumber
                value={availableBalanceUsd}
                prefix="$"
                decimals={2}
                replayKey={replayKey}
                duration={1400}
              />
            </p>
            <p className="text-xs text-[#55545A] mt-1">
              Ready for policy-bounded agent execution
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4">
            <p className="meta-label text-[#92929A]">Locked / Escrowed</p>
            <p className="text-2xl font-semibold text-[#111111] mt-1.5">
              <AnimatedNumber
                value={lockedBalanceUsd}
                prefix="$"
                decimals={2}
                replayKey={replayKey}
                duration={1400}
              />
            </p>
            <p className="text-xs text-[#55545A] mt-1">
              Reserved for pending human approvals
            </p>
          </div>
        </motion.div>

        {/* Step 8: Daily Spending Limit Progress animates 0% -> target over 900ms */}
        <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#55545A]">
              Daily Spending Limit &amp; Remaining Allowance
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#111111]">
              {formatUsd(dailyRemainingUsd)} remaining of {formatUsd(dailyLimitUsd)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white border border-[#E8E8EB] overflow-hidden">
            <motion.div
              key={`${replayKey}-${allowancePercent}`}
              initial={shouldReduceMotion ? false : { width: "0%" }}
              animate={{ width: `${Math.max(4, allowancePercent)}%` }}
              transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
              className="h-full rounded-full bg-[#080808]"
            />
          </div>
        </div>

        {/* Step 9: Sequential Button Entrances */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[
            <motion.div
              key="deposit"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.45 }}
            >
              <ActionButton size="sm" onClick={onDepositClick}>
                <ArrowDownLeft className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                Deposit
              </ActionButton>
            </motion.div>,
            <motion.div
              key="send"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.51 }}
            >
              <Link href="/dashboard/transactions?propose=1">
                <ActionButton variant="wallet" size="sm">
                  <ArrowUpRight className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                  Send
                </ActionButton>
              </Link>
            </motion.div>,
            <motion.div
              key="activity"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.57 }}
            >
              <Link href="/dashboard/audit">
                <ActionButton variant="secondary" size="sm">
                  <Activity className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                  Activity
                </ActionButton>
              </Link>
            </motion.div>,
            <motion.div
              key="manage"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.63 }}
            >
              <Link href="/dashboard/wallets">
                <ActionButton variant="secondary" size="sm">
                  <Sliders className="w-4 h-4 mr-1.5 inline" strokeWidth={1.8} />
                  Manage
                </ActionButton>
              </Link>
            </motion.div>,
          ]}
        </div>
      </div>
    </motion.div>
  );
}
