"use client";

import React from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Shield, Activity, ShieldCheck } from "lucide-react";
import { formatUsd } from "@/lib/utils";

interface WalletBalanceProps {
  ownerName: string;
  walletName: string;
  balanceUsd: number;
  usdcBalance: number;
  isLocked?: boolean;
  onDepositClick?: () => void;
}

export function WalletBalance({
  ownerName,
  walletName,
  balanceUsd,
  usdcBalance,
  isLocked = false,
  onDepositClick,
}: WalletBalanceProps) {
  return (
    <div className="space-y-6">
      {/* Header: Avatar, Greeting, Wallet Name, Armed / Protected Badge */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-[#25242D] border border-white/[0.08] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
            {ownerName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#A6A4AE]">Good evening, {ownerName.split(" ")[0]}</p>
            <p className="font-display font-semibold text-base text-white truncate">
              {walletName}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono-tabular border ${
            isLocked
              ? "bg-[#E96C75]/15 border-[#E96C75]/35 text-[#E96C75]"
              : "bg-[#36B88A]/15 border-[#36B88A]/35 text-[#36B88A]"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.8} />
          {isLocked ? "LOCKED" : "PROTECTED"}
        </span>
      </div>

      {/* Balance Centerpiece */}
      <div className="rounded-[24px] bg-[#1C1B23] border border-white/[0.07] p-5 space-y-5">
        <div className="space-y-1">
          <p className="meta-label text-[#A6A4AE]">Wallet balance (Demo)</p>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-[36px] font-semibold text-white tracking-[-0.03em]">
              {usdcBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="font-mono-tabular text-sm text-[#FFC52F] font-medium">
              USDC
            </span>
          </div>
          <p className="font-mono-tabular text-xs text-[#A6A4AE]">
            ≈ {formatUsd(balanceUsd)} total portfolio value
          </p>
          <p className="text-xs text-[#A6A4AE] pt-1 leading-relaxed">
            Your funds remain protected by independent authorization.
          </p>
        </div>

        {/* 4 Circular Dark Action Buttons with Yellow Icons */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          <button
            type="button"
            onClick={onDepositClick}
            className="flex flex-col items-center gap-2 group cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-[#25242D] group-hover:bg-[#302F38] border border-white/[0.07] flex items-center justify-center transition-colors">
              <ArrowDownLeft className="w-5 h-5 text-[#FFC52F]" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-[#A6A4AE] group-hover:text-white">
              Deposit
            </span>
          </button>

          <Link
            href="/dashboard/transactions?propose=1"
            className="flex flex-col items-center gap-2 group"
          >
            <span className="w-12 h-12 rounded-full bg-[#25242D] group-hover:bg-[#302F38] border border-white/[0.07] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-5 h-5 text-[#FFC52F]" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-[#A6A4AE] group-hover:text-white">
              Send
            </span>
          </Link>

          <Link href="/dashboard/security" className="flex flex-col items-center gap-2 group">
            <span className="w-12 h-12 rounded-full bg-[#25242D] group-hover:bg-[#302F38] border border-white/[0.07] flex items-center justify-center transition-colors">
              <Shield className="w-5 h-5 text-[#FFC52F]" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-[#A6A4AE] group-hover:text-white">
              Guardian
            </span>
          </Link>

          <Link href="/dashboard/audit" className="flex flex-col items-center gap-2 group">
            <span className="w-12 h-12 rounded-full bg-[#25242D] group-hover:bg-[#302F38] border border-white/[0.07] flex items-center justify-center transition-colors">
              <Activity className="w-5 h-5 text-[#FFC52F]" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-[#A6A4AE] group-hover:text-white">
              Activity
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
