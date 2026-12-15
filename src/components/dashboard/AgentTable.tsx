"use client";

import React from "react";
import { StatusBadge } from "@/components/ui/badges";
import { formatUsd, shortenAddress } from "@/lib/utils";
import type { AgentSummaryItem } from "@/components/dashboard/AgentCard";

export function AgentTable({ agents }: { agents: AgentSummaryItem[] }) {
  return (
    <div className="rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-[#E8E8EB]">
              <th className="py-4 px-6 meta-label text-[#92929A]">Agent</th>
              <th className="py-4 px-4 meta-label text-[#92929A]">Wallet</th>
              <th className="py-4 px-4 meta-label text-[#92929A] text-right">
                Transactions
              </th>
              <th className="py-4 px-4 meta-label text-[#92929A] text-right">Spent</th>
              <th className="py-4 px-4 meta-label text-[#92929A] text-right">
                Daily Limit
              </th>
              <th className="py-4 px-6 meta-label text-[#92929A] text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E8EB]">
            {agents.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#92929A]">
                  No agents match the selected filter.
                </td>
              </tr>
            ) : (
              agents.map((ag, idx) => (
                <tr
                  key={ag.id}
                  className="hover:bg-[#F8F8F8]/70 transition-colors"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs text-[#92929A] w-5">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-[#111111]">
                          {ag.agentName}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-[#92929A]">
                          ID: {ag.agentId.slice(-8)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 font-mono-tabular text-xs text-[#55545A]">
                    <div>{ag.name}</div>
                    <div className="text-[11px] text-[#92929A]">
                      {shortenAddress(ag.address, 5)}
                    </div>
                  </td>
                  <td className="py-4 px-4 font-mono-tabular text-sm text-[#111111] text-right">
                    {ag.txCount}
                  </td>
                  <td className="py-4 px-4 font-mono-tabular text-sm font-medium text-[#111111] text-right">
                    {formatUsd(ag.spentVolumeUsd)}
                  </td>
                  <td className="py-4 px-4 font-mono-tabular text-sm text-[#55545A] text-right">
                    {formatUsd(ag.dailyLimitUsd)}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <StatusBadge status={ag.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
