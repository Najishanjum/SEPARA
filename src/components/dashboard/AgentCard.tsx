"use client";

import React from "react";
import { motion } from "framer-motion";
import { Cpu } from "lucide-react";
import { formatUsd, shortenAddress } from "@/lib/utils";

export interface AgentSummaryItem {
  id: string;
  name: string;
  agentId: string;
  agentName: string;
  address: string;
  status: string;
  txCount: number;
  proposalCount: number;
  spentVolumeUsd: number;
  dailyRemainingUsd: number;
  dailyLimitUsd: number;
}

export function AgentCard({
  rank,
  agent,
  highlighted = false,
  delay = 0,
}: {
  rank: number;
  agent: AgentSummaryItem;
  highlighted?: boolean;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3, transition: { duration: 0.2, ease: "easeOut" } }}
      className={`rounded-[20px] p-6 border flex flex-col justify-between gap-5 transition-all ${
        highlighted
          ? "bg-[#080808] text-white border-[#080808] shadow-[0_20px_48px_-16px_rgba(8,8,8,0.45)]"
          : "bg-white text-[#111111] border-[#E8E8EB] hover:border-[#D0D0D6]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center font-mono-tabular text-xs font-semibold ${
            highlighted
              ? "bg-white text-[#080808]"
              : "bg-[#F8F8F8] text-[#111111] border border-[#E8E8EB]"
          }`}
        >
          {rank}
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full font-mono-tabular text-[10px] uppercase tracking-[0.08em] ${
            highlighted
              ? "bg-white/12 text-white"
              : "bg-[#36B88A]/12 text-[#1D855F]"
          }`}
        >
          {agent.status}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <div
          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
            highlighted
              ? "bg-white/10 text-[#FFC52F]"
              : "bg-[#F8F8F8] border border-[#E8E8EB] text-[#111111]"
          }`}
        >
          <Cpu className="w-5 h-5" strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-[17px] tracking-[-0.02em] truncate">
            {agent.agentName}
          </p>
          <p
            className={`font-mono-tabular text-[11px] truncate ${
              highlighted ? "text-white/65" : "text-[#92929A]"
            }`}
          >
            {shortenAddress(agent.address, 5)} · {agent.agentId.slice(-6)}
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-current/10 flex items-end justify-between gap-3">
        <div>
          <p
            className={`meta-label ${
              highlighted ? "text-white/60" : "text-[#92929A]"
            }`}
          >
            Spending Volume
          </p>
          <p className="font-mono-tabular text-[28px] font-semibold tracking-[-0.03em] leading-tight mt-0.5">
            {formatUsd(agent.spentVolumeUsd)}
          </p>
        </div>
        <div className="text-right font-mono-tabular text-xs">
          <p className={highlighted ? "text-white/85" : "text-[#111111]"}>
            {agent.txCount} txns
          </p>
          <p className={highlighted ? "text-white/60" : "text-[#92929A]"}>
            {formatUsd(agent.dailyRemainingUsd)} left
          </p>
        </div>
      </div>
    </motion.div>
  );
}
