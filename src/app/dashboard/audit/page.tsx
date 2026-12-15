"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Search, FileSearch, X, ShieldCheck } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge } from "@/components/ui/badges";
import { formatRelativeTime, shortenAddress } from "@/lib/utils";

interface AuditRecord {
  id: string;
  eventType: string;
  actorType: string;
  actorId: string;
  requestId?: string | null;
  humanIntent?: string | null;
  agentRequestJson?: string | null;
  policyVersion?: number | null;
  policyDecision?: string | null;
  humanDecision?: string | null;
  signerResult?: string | null;
  txHash?: string | null;
  summary: string;
  integrityHash: string;
  createdAt: string;
  wallet?: { name: string; address: string } | null;
}

const CATEGORIES = [
  { key: "ALL", label: "All events" },
  { key: "PROPOSALS", label: "Proposals" },
  { key: "POLICY_UPDATES", label: "Policy updates" },
  { key: "APPROVALS", label: "Approvals" },
  { key: "REJECTIONS", label: "Rejections" },
  { key: "EXECUTIONS", label: "Executions" },
  { key: "SECURITY", label: "Security events" },
];

export default function AuditLogsPage() {
  const [events, setEvents] = useState<AuditRecord[]>([]);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<AuditRecord | null>(null);

  const loadAudit = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/audit?category=${category}&q=${encodeURIComponent(search)}`
      );
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  async function handleExportCsv() {
    const res = await fetch(
      `/api/audit?category=${category}&q=${encodeURIComponent(search)}&format=csv`
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `separa-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <FadeIn delay={0.08}>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
              HASH-CHAINED LEDGER
            </span>
          </FadeIn>
          <WordReveal
            text="Audit logs"
            as="h1"
            className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A]">
              Chronological record of intent, policy checks, owner approvals, and signer
              outcomes.
            </p>
          </FadeIn>
        </div>

        <ActionButton variant="secondary" onClick={handleExportCsv}>
          <Download className="w-4 h-4 mr-1.5 inline" />
          Export CSV
        </ActionButton>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`h-9 px-4 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                category === cat.key
                  ? "bg-[#080808] border-[#080808] text-white"
                  : "bg-white border-[#E8E8EB] text-[#111111] hover:bg-[#F8F8F8]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#92929A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Request ID, actor, txHash..."
            className="h-9 pl-9 pr-4 rounded-full bg-white border border-[#E8E8EB] text-xs text-[#111111] w-full sm:w-64"
          />
        </div>
      </div>

      {/* Audit Table */}
      <div className="rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E8E8EB]">
                <th className="py-4 px-6 meta-label text-[#92929A]">Event Type</th>
                <th className="py-4 px-4 meta-label text-[#92929A]">Actor</th>
                <th className="py-4 px-4 meta-label text-[#92929A]">Request / Policy</th>
                <th className="py-4 px-4 meta-label text-[#92929A]">Summary</th>
                <th className="py-4 px-6 meta-label text-[#92929A] text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E8EB]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#92929A]">
                    Loading audit chain...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#92929A]">
                    No audit events match this filter.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="hover:bg-[#F8F8F8] cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-6">
                      <StatusBadge status={ev.eventType} />
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <div className="text-[#111111] font-semibold">{ev.actorId}</div>
                      <div className="font-mono-tabular text-[10.5px] text-[#92929A]">
                        {ev.actorType}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#55545A]">
                      <div>{ev.requestId || "—"}</div>
                      {ev.policyVersion && (
                        <div className="text-[10.5px] text-[#92929A]">
                          Policy v{ev.policyVersion}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#111111] max-w-md truncate">
                      {ev.summary}
                    </td>
                    <td className="py-4 px-6 font-mono-tabular text-xs text-[#92929A] text-right">
                      {formatRelativeTime(ev.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="fixed inset-0 bg-[#111111]/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 w-full max-w-lg bg-white border-l border-[#E8E8EB] h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between pb-4 border-b border-[#E8E8EB]">
                <div className="flex items-center gap-2.5">
                  <FileSearch className="w-5 h-5 text-[#111111]" />
                  <div>
                    <p className="meta-label text-[#92929A]">AUDIT RECORD INSPECTOR</p>
                    <h3 className="font-display text-lg font-bold text-[#111111]">
                      {selectedEvent.eventType}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="text-[#92929A] hover:text-[#111111]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Timestamp</span>
                  <span className="font-mono-tabular text-[#111111]">
                    {new Date(selectedEvent.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#92929A]">Actor</span>
                  <span className="text-[#111111] font-medium">
                    {selectedEvent.actorId} ({selectedEvent.actorType})
                  </span>
                </div>
                {selectedEvent.requestId && (
                  <div className="flex justify-between">
                    <span className="text-[#92929A]">Request ID</span>
                    <span className="font-mono-tabular text-[#111111]">
                      {selectedEvent.requestId}
                    </span>
                  </div>
                )}
                {selectedEvent.txHash && (
                  <div className="flex justify-between">
                    <span className="text-[#92929A]">Tx Hash</span>
                    <span className="font-mono-tabular text-[#6254F4]">
                      {shortenAddress(selectedEvent.txHash, 8)}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2 text-xs">
                <p className="meta-label text-[#92929A]">Summary</p>
                <p className="text-[#111111] leading-relaxed">{selectedEvent.summary}</p>
                {selectedEvent.humanIntent && (
                  <>
                    <p className="meta-label text-[#92929A] pt-2">Human Intent</p>
                    <p className="text-[#55545A]">{selectedEvent.humanIntent}</p>
                  </>
                )}
              </div>

              {selectedEvent.agentRequestJson && (
                <div className="rounded-2xl bg-[#141318] text-white p-4 space-y-2">
                  <p className="meta-label text-[#FFC52F]">Raw Agent Request</p>
                  <pre className="font-mono-tabular text-[11px] text-[#A6A4AE] whitespace-pre-wrap break-all">
                    {JSON.stringify(JSON.parse(selectedEvent.agentRequestJson), null, 2)}
                  </pre>
                </div>
              )}

              <div className="rounded-2xl bg-[#141318] text-white p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[#36B88A]">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="meta-label">Chained Integrity Hash</span>
                </div>
                <p className="font-mono-tabular text-[11px] text-[#A6A4AE] break-all">
                  {selectedEvent.integrityHash}
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
