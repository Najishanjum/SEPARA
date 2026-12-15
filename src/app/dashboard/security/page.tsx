"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  Lock,
  Unlock,
  Ban,
  KeyRound,
  Sliders,
  Fingerprint,
  Cpu,
  Radio,
  AlertTriangle,
} from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge } from "@/components/ui/badges";
import { OwnerAuthModal, type OwnerAuthResult } from "@/components/ui/owner-auth-modal";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";
import { formatRelativeTime } from "@/lib/utils";

interface SecurityData {
  globalEmergencyLock: boolean;
  hasPasskeyRegistered: boolean;
  connectedWeb3Address: string | null;
  wallets: Array<{ id: string; name: string; status: string }>;
  events: Array<{
    id: string;
    severity: string;
    category: string;
    title: string;
    description: string;
    blockedAction?: string | null;
    actor: string;
    createdAt: string;
  }>;
}

export default function SecurityCenterPage() {
  const { user, refreshSession, selectedNetwork } = useDashboard();
  const { toast } = useToast();
  const [data, setData] = useState<SecurityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lockModalOpen, setLockModalOpen] = useState(false);

  const loadSecurity = useCallback(async () => {
    try {
      const res = await fetch("/api/security");
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSecurity();
  }, [loadSecurity]);

  async function handleToggleEmergencyLock(auth: OwnerAuthResult) {
    const targetLocked = !data?.globalEmergencyLock;
    const res = await fetch("/api/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locked: targetLocked, ...auth }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Failed to update Emergency Lock.");

    toast({
      title: targetLocked
        ? "Emergency Lock Activated"
        : "Autonomous Operations Restored",
      description: targetLocked
        ? "All new proposals and signer executions are halted."
        : "Owner credentials verified; policy-bounded operations resumed.",
      tone: targetLocked ? "info" : "success",
    });

    await loadSecurity();
    await refreshSession();
  }

  if (loading || !data) {
    return <div className="h-96 rounded-[24px] bg-white animate-pulse" />;
  }

  const activeWalletsCount = data.wallets.filter((w) => w.status === "ACTIVE").length;

  const postureCards = [
    {
      label: "Key Isolation",
      value: "Server Enclave",
      detail: "Zero private keys exposed to agent runtime or browser",
      ok: true,
      icon: KeyRound,
    },
    {
      label: "Agent Permissions",
      value: `${activeWalletsCount} Active · Propose Only`,
      detail: "API tokens strictly limited to /api/agent/proposals",
      ok: !data.globalEmergencyLock,
      icon: Cpu,
    },
    {
      label: "Approval Channel",
      value: data.hasPasskeyRegistered ? "Owner + Passkey" : "Owner Password",
      detail: "Independent authentication unreachable by agents",
      ok: true,
      icon: Fingerprint,
    },
    {
      label: "Policy Enforcement",
      value: data.globalEmergencyLock ? "LOCKED (Fail-Closed)" : "Enforcing Rules",
      detail: "Fresh backend checks before every signature",
      ok: !data.globalEmergencyLock,
      icon: Sliders,
    },
    {
      label: "Signer Availability",
      value: data.globalEmergencyLock ? "Halted by Lock" : "ERC-4337 Online",
      detail: "Verifies policy version and HMAC binding pre-sign",
      ok: !data.globalEmergencyLock,
      icon: ShieldCheck,
    },
    {
      label: "Network Status",
      value: `${selectedNetwork} · Simulation`,
      detail: "Local SQLite + simulated Base execution",
      ok: true,
      icon: Radio,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <FadeIn delay={0.08}>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
              RUNTIME BOUNDARIES
            </span>
          </FadeIn>
          <WordReveal
            text="Security center"
            as="h1"
            className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A]">
              Monitor isolation invariants, inspect blocked channel attempts, and toggle the
              global Emergency Lock.
            </p>
          </FadeIn>
        </div>

        {data.globalEmergencyLock ? (
          <ActionButton onClick={() => setLockModalOpen(true)}>
            <Unlock className="w-4 h-4 mr-1.5 inline" />
            Restore Operations (Owner Auth)
          </ActionButton>
        ) : (
          <ActionButton variant="danger" onClick={() => setLockModalOpen(true)}>
            <Lock className="w-4 h-4 mr-1.5 inline" />
            Trigger Emergency Lock
          </ActionButton>
        )}
      </div>

      {/* 6 Status Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {postureCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[20px] bg-white border border-[#E8E8EB] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="meta-label text-[#92929A]">{card.label}</span>
                <div className="w-9 h-9 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] flex items-center justify-center">
                  <Icon
                    className={`w-4 h-4 ${card.ok ? "text-[#111111]" : "text-[#C2414B]"}`}
                    strokeWidth={1.8}
                  />
                </div>
              </div>
              <p className="font-display text-lg font-bold text-[#111111]">{card.value}</p>
              <p className="text-xs text-[#55545A]">{card.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Hard Boundaries Dark Panel */}
      <div className="rounded-[24px] bg-[#141318] text-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="meta-label text-[#FFC52F]">ARCHITECTURAL INVARIANTS</p>
            <h2 className="font-display text-xl font-bold mt-1">
              Permission Separation Boundaries
            </h2>
          </div>
          <span className="meta-label text-[#36B88A]">FAIL-CLOSED</span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "Agent cannot access signer",
              detail: "Signing secrets live solely on the backend and never enter agent responses.",
            },
            {
              title: "Agent cannot edit policies",
              detail: "Policy routes reject spk_ Bearer tokens with HTTP 403 and log an alert.",
            },
            {
              title: "Agent cannot approve requests",
              detail: "Human approvals require independent owner password or WebAuthn proof.",
            },
            {
              title: "Cryptographic binding",
              detail: "Every approval HMAC-binds Request ID, Amount, Recipient, Chain ID, Nonce, and Policy Version.",
            },
          ].map((inv) => (
            <div
              key={inv.title}
              className="rounded-2xl bg-[#1C1B23] border border-white/[0.07] p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-[#E96C75]">
                <Ban className="w-4 h-4 shrink-0" />
                <p className="text-xs font-semibold text-white">{inv.title}</p>
              </div>
              <p className="text-xs text-[#A6A4AE] leading-relaxed">{inv.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Security Events Table */}
      <div className="rounded-[20px] bg-white border border-[#E8E8EB] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8E8EB] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#F2B84B]" />
          <h2 className="font-display text-lg font-bold text-[#111111]">
            Security &amp; Isolation Event Log
          </h2>
        </div>

        <div className="divide-y divide-[#E8E8EB]">
          {data.events.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#92929A]">
              No security events recorded.
            </div>
          ) : (
            data.events.map((ev) => (
              <div
                key={ev.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8F8F8]/60"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={ev.severity} />
                    <span className="font-mono-tabular text-[11px] text-[#92929A]">
                      {ev.category}
                    </span>
                    <span className="text-sm font-semibold text-[#111111]">{ev.title}</span>
                  </div>
                  <p className="text-xs text-[#55545A]">{ev.description}</p>
                </div>
                <div className="text-right font-mono-tabular text-[11px] text-[#92929A] shrink-0">
                  <div>{ev.actor}</div>
                  <div>{formatRelativeTime(ev.createdAt)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <OwnerAuthModal
        open={lockModalOpen}
        onClose={() => setLockModalOpen(false)}
        title={
          data.globalEmergencyLock
            ? "Restore Autonomous Operations?"
            : "Activate Global Emergency Lock?"
        }
        description={
          data.globalEmergencyLock
            ? "Clearing the Emergency Lock re-enables policy-bounded proposals and signing."
            : "Emergency Lock immediately pauses all agent proposals and disables signer operations."
        }
        confirmLabel={
          data.globalEmergencyLock ? "Verify & Restore" : "Activate Emergency Lock"
        }
        danger={!data.globalEmergencyLock}
        userEmail={user?.email}
        hasPasskey={Boolean(user?.webauthnCredentialId)}
        onConfirm={handleToggleEmergencyLock}
      />
    </div>
  );
}
