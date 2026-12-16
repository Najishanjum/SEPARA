"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  KeyRound,
  Fingerprint,
  AlertCircle,
  CheckCircle2,
  X,
  Globe,
} from "lucide-react";
import { ActionButton } from "@/components/ui/buttons";
import { ApprovalTimeline, AUTHORIZATION_STEPS } from "@/components/wallet/ApprovalTimeline";
import { formatUsd, shortenAddress } from "@/lib/utils";
import type { ProposalDetailRecord } from "@/components/dashboard/transaction-drawer";
import {
  formatFirebaseAuthError,
  isFirebaseClientConfigured,
  reauthenticateWithFirebaseGoogle,
} from "@/lib/firebase/client";

interface PaymentApprovalProps {
  proposal: ProposalDetailRecord;
  userEmail?: string;
  hasPasskey?: boolean;
  onClose: () => void;
  onCompleted: () => Promise<void> | void;
}

export function PaymentApprovalFlow({
  proposal,
  userEmail,
  hasPasskey = false,
  onClose,
  onCompleted,
}: PaymentApprovalProps) {
  const [screen, setScreen] = useState<1 | 2 | 3>(1);
  const [checkReviewed, setCheckReviewed] = useState(false);
  const [checkIrreversible, setCheckIrreversible] = useState(false);
  const [authMode, setAuthMode] = useState<
    "OWNER_PASSWORD" | "WEBAUTHN_SIMULATION" | "WEBAUTHN_PASSKEY" | "FIREBASE_REAUTH"
  >("OWNER_PASSWORD");
  const [password, setPassword] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [result, setResult] = useState<{
    txHash?: string;
    signatureDigest?: string;
    timestamp: string;
  } | null>(null);

  const isDemoUser = userEmail === "demo@separa.security";
  const firebaseAvailable = isFirebaseClientConfigured() && !isDemoUser;

  async function handleApprove() {
    setError(null);
    if (!checkReviewed || !checkIrreversible) {
      setError("Confirm both review checkboxes before authorizing.");
      return;
    }

    let webauthnAssertion: { credentialId?: string; challenge?: string } | undefined;
    let firebaseIdToken: string | undefined;

    if (authMode === "WEBAUTHN_PASSKEY") {
      if (!hasPasskey || typeof window === "undefined" || !window.PublicKeyCredential) {
        setError("No WebAuthn passkey enrolled. Use Owner Password or Passkey Sim.");
        return;
      }
      const challengeBytes = new Uint8Array(24);
      crypto.getRandomValues(challengeBytes);
      const challengeHex = Array.from(challengeBytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const assertion = (await navigator.credentials.get({
        publicKey: {
          challenge: challengeBytes,
          timeout: 60000,
          userVerification: "preferred",
        },
      })) as PublicKeyCredential | null;
      if (!assertion) {
        setError("Passkey verification cancelled.");
        return;
      }
      webauthnAssertion = { credentialId: assertion.id, challenge: challengeHex };
    } else if (authMode === "FIREBASE_REAUTH") {
      try {
        firebaseIdToken = await reauthenticateWithFirebaseGoogle();
      } catch (err) {
        setError(formatFirebaseAuthError(err));
        return;
      }
    } else if (!password.trim()) {
      setError("Owner password is required for cryptographic binding.");
      return;
    }

    // Enter Screen 2: Animated checklist
    setScreen(2);
    setActiveStep(1);

    const stepTimer = setInterval(() => {
      setActiveStep((prev) => (prev < AUTHORIZATION_STEPS.length - 1 ? prev + 1 : prev));
    }, 260);

    try {
      const res = await fetch(`/api/approvals/${proposal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: "APPROVED",
          authMode,
          password: password || undefined,
          firebaseIdToken,
          webauthnAssertion,
        }),
      });
      const data = await res.json();
      clearInterval(stepTimer);

      if (!res.ok) {
        setScreen(1);
        setError(data.error || "Authorization denied.");
        return;
      }

      setActiveStep(AUTHORIZATION_STEPS.length);
      setTimeout(async () => {
        setResult({
          txHash: data.txHash,
          signatureDigest: data.signatureDigest,
          timestamp: new Date().toLocaleString(),
        });
        setScreen(3);
        await onCompleted();
      }, 450);
    } catch (err) {
      clearInterval(stepTimer);
      setScreen(1);
      setError(err instanceof Error ? err.message : "Network error");
    }
  }

  async function handleReject() {
    setError(null);
    let firebaseIdToken: string | undefined;
    if (authMode === "FIREBASE_REAUTH") {
      try {
        firebaseIdToken = await reauthenticateWithFirebaseGoogle();
      } catch (err) {
        setError(formatFirebaseAuthError(err));
        return;
      }
    } else if (!password.trim() && authMode !== "WEBAUTHN_PASSKEY") {
      setError("Enter owner password to confirm rejection.");
      return;
    }
    setRejecting(true);
    try {
      const res = await fetch(`/api/approvals/${proposal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: "REJECTED",
          authMode,
          password: password || undefined,
          firebaseIdToken,
          reason: "Rejected by human owner in Approval Center.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Rejection failed.");
        return;
      }
      await onCompleted();
      onClose();
    } finally {
      setRejecting(false);
    }
  }

  return (
    <div className="rounded-[28px] bg-[#141318] text-white border border-white/[0.08] p-5 sm:p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.75)] space-y-5 max-h-[90vh] overflow-y-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <span className="meta-label text-[#A6A4AE]">
          SEPARA MOBILE APPROVAL · {proposal.requestId}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-[#25242D] hover:bg-[#302F38] flex items-center justify-center text-[#A6A4AE] hover:text-white cursor-pointer"
          aria-label="Close approval screen"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* SCREEN 1: Approve this payment? */}
      {screen === 1 && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-[26px] font-bold tracking-[-0.04em] text-white">
              Approve this payment?
            </h3>
            <p className="text-xs text-[#A6A4AE]">
              Proposed by <span className="text-white font-medium">{proposal.agent?.name}</span>
            </p>
          </div>

          {/* Yellow payment summary card */}
          <div className="rounded-[22px] bg-[#FFC52F] text-[#141318] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="meta-label text-[#141318]/70">PAYMENT AMOUNT</p>
                <p className="font-mono-tabular text-[32px] font-semibold tracking-[-0.03em] mt-0.5">
                  {proposal.amount} {proposal.token}
                </p>
                <p className="text-xs font-mono-tabular text-[#141318]/80">
                  {formatUsd(proposal.amountUsd)} demo equivalent
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#141318] text-white font-mono-tabular text-[10px] uppercase">
                {proposal.network}
              </span>
            </div>

            <div className="pt-3 border-t border-[#141318]/15 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#141318]/70">Recipient</span>
                <span className="font-mono-tabular font-semibold">
                  {shortenAddress(proposal.recipient, 6)}
                </span>
              </div>
              <div className="pt-1">
                <span className="text-[#141318]/70 block">Purpose</span>
                <span className="font-medium">{proposal.purpose}</span>
              </div>
            </div>
          </div>

          {/* Dark charcoal private transaction details */}
          <div className="rounded-[20px] bg-[#25242D] border border-white/[0.07] p-4 space-y-2 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#A6A4AE]">Recipient address</span>
              <span className="text-white">{shortenAddress(proposal.recipient, 8)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#A6A4AE]">Calldata hash</span>
              <span className="text-[#A6A4AE]">{shortenAddress(proposal.calldataHash, 6)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#A6A4AE]">Policy status</span>
              <span className="text-[#F2B84B]">v{proposal.policyVersion} · Human Required</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#A6A4AE]">Request ID / Nonce</span>
              <span className="text-white">
                {proposal.requestId} · #{proposal.nonce}
              </span>
            </div>
          </div>

          {/* Two confirmation checkboxes */}
          <div className="space-y-2.5 rounded-[18px] bg-[#1C1B23] border border-white/[0.07] p-4">
            <label className="flex items-start gap-2.5 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={checkReviewed}
                onChange={(e) => setCheckReviewed(e.target.checked)}
                className="mt-0.5 accent-[#FFC52F]"
              />
              <span>I reviewed the recipient and amount.</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={checkIrreversible}
                onChange={(e) => setCheckIrreversible(e.target.checked)}
                className="mt-0.5 accent-[#FFC52F]"
              />
              <span>I understand this action cannot be automatically reversed.</span>
            </label>
          </div>

          {/* Owner Auth Channel */}
          <div className="space-y-2.5 rounded-[18px] bg-[#1C1B23] border border-white/[0.07] p-4">
            <div className={`grid gap-1.5 ${firebaseAvailable ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
              {(
                [
                  { id: "OWNER_PASSWORD", label: "Password", icon: KeyRound },
                  { id: "WEBAUTHN_SIMULATION", label: "Passkey Sim", icon: Fingerprint },
                  { id: "WEBAUTHN_PASSKEY", label: "WebAuthn", icon: Fingerprint },
                  ...(firebaseAvailable
                    ? [{ id: "FIREBASE_REAUTH" as const, label: "Google", icon: Globe }]
                    : []),
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = authMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAuthMode(m.id)}
                    className={`py-2 px-2 rounded-full text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#FFC52F] text-[#141318]"
                        : "bg-[#25242D] text-[#A6A4AE] hover:text-white"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {authMode === "WEBAUTHN_SIMULATION" && (
              <p className="text-[11px] text-[#A6A4AE]">
                Simulated biometric prompt — still verifies your real owner password on the
                server (never fakes a cryptographic hardware signature).
              </p>
            )}

            {authMode === "FIREBASE_REAUTH" && (
              <p className="text-[11px] text-[#A6A4AE]">
                Prompts Google popup re-authentication for{" "}
                <strong className="text-white">{userEmail}</strong> and verifies a fresh Firebase ID token on the server.
              </p>
            )}

            {authMode !== "WEBAUTHN_PASSKEY" && authMode !== "FIREBASE_REAUTH" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A6A4AE]">Owner password</span>
                  {isDemoUser && (
                    <button
                      type="button"
                      onClick={() => setPassword("SeparaDemo2026!")}
                      className="text-[#FFC52F] font-mono-tabular hover:underline cursor-pointer"
                    >
                      Fill demo password
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter owner password"
                  className="w-full h-10 rounded-xl bg-[#141318] border border-white/10 px-3 text-xs text-white placeholder:text-[#A6A4AE]/50 focus:outline-none focus:border-[#FFC52F]"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#E96C75]/15 border border-[#E96C75]/35 p-3 text-xs text-[#E96C75]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <ActionButton
              variant="wallet"
              className="w-full"
              onClick={handleApprove}
            >
              Approve and authorize
            </ActionButton>
            <ActionButton
              variant="secondaryDark"
              className="w-full"
              loading={rejecting}
              onClick={handleReject}
            >
              Reject request
            </ActionButton>
          </div>
        </div>
      )}

      {/* SCREEN 2: Payment authorization animated checklist */}
      {screen === 2 && <ApprovalTimeline activeStep={activeStep} />}

      {/* SCREEN 3: Payment completed. */}
      {screen === 3 && result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#36B88A]/20 text-[#36B88A] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="meta-label text-[#36B88A]">SCREEN 03 · EXECUTED (SIMULATED)</p>
              <h3 className="font-display text-2xl font-bold text-white tracking-[-0.04em]">
                Payment completed.
              </h3>
            </div>
          </div>

          {/* Yellow payment amount card */}
          <div className="rounded-[22px] bg-[#FFC52F] text-[#141318] p-5">
            <p className="meta-label text-[#141318]/70">AUTHORIZED AMOUNT</p>
            <p className="font-mono-tabular text-[34px] font-semibold tracking-[-0.03em] mt-1">
              {proposal.amount} {proposal.token}
            </p>
            <p className="text-xs text-[#141318]/80 mt-0.5">{proposal.purpose}</p>
          </div>

          {/* Violet secondary private information card */}
          <div className="rounded-[22px] bg-[#6254F4] text-white p-5 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 pb-1 border-b border-white/15">
              <ShieldCheck className="w-4 h-4" />
              <span className="meta-label text-white/90">CRYPTOGRAPHIC CONFIRMATION</span>
            </div>
            <div className="flex justify-between gap-2 font-mono-tabular">
              <span className="text-white/75">Recipient</span>
              <span>{shortenAddress(proposal.recipient, 6)}</span>
            </div>
            <div className="flex justify-between gap-2 font-mono-tabular">
              <span className="text-white/75">Tx hash (Simulated)</span>
              <span>{shortenAddress(result.txHash, 8)}</span>
            </div>
            <div className="flex justify-between gap-2 font-mono-tabular">
              <span className="text-white/75">Approval HMAC</span>
              <span>{shortenAddress(result.signatureDigest, 6)}</span>
            </div>
            <div className="flex justify-between gap-2 font-mono-tabular">
              <span className="text-white/75">Network</span>
              <span>{proposal.network} (ERC-4337 Sim)</span>
            </div>
            <div className="flex justify-between gap-2 font-mono-tabular">
              <span className="text-white/75">Timestamp</span>
              <span>{result.timestamp}</span>
            </div>
          </div>

          <ActionButton variant="wallet" className="w-full" onClick={onClose}>
            Done
          </ActionButton>
        </motion.div>
      )}
    </div>
  );
}
