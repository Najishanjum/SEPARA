"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, Fingerprint, KeyRound, X, AlertCircle, Globe } from "lucide-react";
import { ActionButton } from "@/components/ui/buttons";
import {
  isFirebaseClientConfigured,
  reauthenticateWithFirebaseGoogle,
} from "@/lib/firebase/client";

export interface OwnerAuthResult {
  password?: string;
  firebaseIdToken?: string;
  authMode:
    | "OWNER_PASSWORD"
    | "WEBAUTHN_PASSKEY"
    | "WEBAUTHN_SIMULATION"
    | "FIREBASE_REAUTH";
  webauthnAssertion?: {
    credentialId?: string;
    challenge?: string;
  };
}

export function OwnerAuthModal({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Authorize Action",
  danger = false,
  userEmail,
  hasPasskey = false,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  userEmail?: string;
  hasPasskey?: boolean;
  onConfirm: (auth: OwnerAuthResult) => Promise<void> | void;
  children?: React.ReactNode;
}) {
  const [authMode, setAuthMode] = useState<
    "OWNER_PASSWORD" | "WEBAUTHN_PASSKEY" | "WEBAUTHN_SIMULATION" | "FIREBASE_REAUTH"
  >("OWNER_PASSWORD");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isDemoUser = userEmail === "demo@separa.security";
  const firebaseAvailable = isFirebaseClientConfigured() && !isDemoUser;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (authMode === "WEBAUTHN_PASSKEY") {
        if (!hasPasskey || typeof window === "undefined" || !window.PublicKeyCredential) {
          throw new Error(
            "No WebAuthn passkey registered on this profile. Register one in Settings or use Owner Password."
          );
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
          throw new Error("Passkey verification was cancelled.");
        }

        await onConfirm({
          authMode: "WEBAUTHN_PASSKEY",
          webauthnAssertion: {
            credentialId: assertion.id,
            challenge: challengeHex,
          },
        });
      } else if (authMode === "FIREBASE_REAUTH") {
        const firebaseIdToken = await reauthenticateWithFirebaseGoogle();
        await onConfirm({
          authMode: "FIREBASE_REAUTH",
          firebaseIdToken,
        });
      } else {
        if (!password.trim()) {
          throw new Error("Owner password is required for independent authorization.");
        }
        await onConfirm({
          authMode,
          password,
        });
      }
      setPassword("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authorization failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-lg rounded-[24px] bg-white border border-[#E8E8EB] shadow-[0_28px_70px_-20px_rgba(17,17,17,0.3)] overflow-hidden"
          >
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-[#E8E8EB]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    danger
                      ? "bg-[#E96C75]/12 border-[#E96C75]/30 text-[#C2414B]"
                      : "bg-[#F8F8F8] border-[#E8E8EB] text-[#111111]"
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
                </div>
                <div>
                  <p className="meta-label text-[#92929A]">Isolated Owner Channel</p>
                  <h3 className="font-display text-lg font-bold text-[#111111] tracking-[-0.03em]">
                    {title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-[#92929A] hover:text-[#111111] p-1.5 rounded-full hover:bg-[#F8F8F8] transition-colors cursor-pointer"
                aria-label="Close authorization modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <p className="text-sm text-[#55545A] leading-relaxed">{description}</p>

              {children}

              <div className="space-y-2">
                <label className="meta-label text-[#92929A] block">
                  Verification Channel
                </label>
                <div className={`grid gap-2 ${firebaseAvailable ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
                  {(
                    [
                      { id: "OWNER_PASSWORD", label: "Password", icon: KeyRound },
                      { id: "WEBAUTHN_SIMULATION", label: "Passkey Sim", icon: Fingerprint },
                      { id: "WEBAUTHN_PASSKEY", label: "WebAuthn", icon: Fingerprint },
                      ...(firebaseAvailable
                        ? [{ id: "FIREBASE_REAUTH" as const, label: "Google", icon: Globe }]
                        : []),
                    ] as const
                  ).map((mode) => {
                    const Icon = mode.icon;
                    const active = authMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setAuthMode(mode.id)}
                        className={`px-3 py-2.5 rounded-full border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#080808] border-[#080808] text-white"
                            : "bg-[#F8F8F8] border-[#E8E8EB] text-[#55545A] hover:text-[#111111]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.8} />
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {authMode === "WEBAUTHN_SIMULATION" && (
                <div className="rounded-xl bg-[#6254F4]/8 border border-[#6254F4]/25 px-3.5 py-2.5 text-xs text-[#55545A]">
                  <span className="text-[#5243E8] font-semibold">Simulation Notice:</span>{" "}
                  Simulated biometric UX — requires your real server-verified owner password
                  below and never claims a hardware biometric signature.
                </div>
              )}

              {authMode === "FIREBASE_REAUTH" ? (
                <div className="rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] p-3.5 text-xs text-[#55545A]">
                  Re-authenticate via Google popup (<strong className="text-[#111111]">{userEmail}</strong>) to issue a fresh Firebase ID token for this owner action.
                </div>
              ) : authMode === "WEBAUTHN_PASSKEY" ? (
                <div className="rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] p-3.5 text-xs text-[#55545A]">
                  {hasPasskey ? (
                    <span>
                      Ready to prompt browser WebAuthn assertion for{" "}
                      <strong className="text-[#111111]">{userEmail}</strong>.
                    </span>
                  ) : (
                    <span>
                      No hardware passkey enrolled yet. Enroll one in{" "}
                      <strong className="text-[#111111]">Settings → Passkeys</strong> or switch
                      to Owner Password.
                    </span>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="owner-reauth-password"
                      className="text-xs font-medium text-[#55545A]"
                    >
                      Owner Password ({userEmail || "owner"})
                    </label>
                    {isDemoUser && (
                      <button
                        type="button"
                        onClick={() => setPassword("SeparaDemo2026!")}
                        className="text-[11px] font-mono-tabular text-[#6254F4] hover:underline cursor-pointer"
                      >
                        Fill demo password
                      </button>
                    )}
                  </div>
                  <input
                    id="owner-reauth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter owner account password"
                    autoFocus
                    className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111] placeholder:text-[#92929A] focus:outline-none focus:border-[#080808]"
                  />
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-[#E96C75]/12 border border-[#E96C75]/35 p-3 text-xs text-[#C2414B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <ActionButton type="button" variant="secondary" onClick={onClose}>
                  Cancel
                </ActionButton>
                <ActionButton
                  type="submit"
                  variant={danger ? "danger" : "primary"}
                  loading={submitting}
                >
                  {confirmLabel}
                </ActionButton>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
