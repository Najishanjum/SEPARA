"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, UserCheck, RotateCcw, Shield, Wallet, LogOut, Database } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

export default function SettingsPage() {
  const router = useRouter();
  const { user, authProvider, signInProvider, supabaseConfigured, firebaseConfigured, refreshSession, signOut } = useDashboard();
  const { toast } = useToast();

  const [draftName, setDraftName] = useState<string | null>(null);
  const name = draftName ?? user?.name ?? "";
  const [savingName, setSavingName] = useState(false);
  const [enrollingPasskey, setEnrollingPasskey] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to update profile.");
      toast({ title: "Owner profile updated", tone: "success" });
      await refreshSession();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "error",
      });
    } finally {
      setSavingName(false);
    }
  }

  async function handleEnrollPasskey() {
    if (typeof window === "undefined" || !window.PublicKeyCredential) {
      toast({
        title: "WebAuthn unavailable",
        description: "This browser does not expose navigator.credentials.create.",
        tone: "error",
      });
      return;
    }

    setEnrollingPasskey(true);
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const userIdBytes = new TextEncoder().encode(user?.id || "separa-owner");

      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "SEPARA Owner Control Plane" },
          user: {
            id: userIdBytes,
            name: user?.email || "owner@separa.security",
            displayName: user?.name || "SEPARA Owner",
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 },
          ],
          authenticatorSelection: { userVerification: "preferred" },
          timeout: 60000,
        },
      })) as PublicKeyCredential | null;

      if (!cred) throw new Error("Passkey enrollment was cancelled.");

      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webauthnCredentialId: cred.id,
          webauthnPublicKey: "webauthn-enrolled",
        }),
      });
      if (!res.ok) throw new Error("Failed to store passkey credential ID.");

      toast({
        title: "WebAuthn Passkey Enrolled",
        description: "You can now select WebAuthn in Policy & Approval ceremonies.",
        tone: "success",
      });
      await refreshSession();
    } catch (err) {
      toast({
        title: "Passkey enrollment failed",
        description:
          err instanceof Error
            ? err.message
            : "Ensure your browser/device supports platform authenticators.",
        tone: "error",
      });
    } finally {
      setEnrollingPasskey(false);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed.");
      toast({ title: "Demo workspace reset to initial state", tone: "success" });
      await refreshSession();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-2">
        <FadeIn delay={0.08}>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
            OWNER CHANNEL CONFIGURATION
          </span>
        </FadeIn>
        <WordReveal
          text="Settings"
          as="h1"
          className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
        />
        <FadeIn delay={0.2}>
          <p className="text-[15.5px] text-[#55545A]">
            Manage your owner identity, WebAuthn passkeys, connected Web3 wallet, and
            sandbox state.
          </p>
        </FadeIn>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#111111]" strokeWidth={1.8} />
          <h2 className="font-display text-lg font-bold text-[#111111]">
            Owner Identity
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#55545A]">Owner Display Name</label>
            <input
              value={name}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#55545A]">Owner Email</label>
            <input
              disabled
              value={user?.email ?? ""}
              className="w-full h-11 rounded-xl bg-[#F8F8F8]/60 border border-[#E8E8EB] px-3.5 text-sm text-[#92929A]"
            />
          </div>
        </div>

        <ActionButton type="submit" size="sm" loading={savingName}>
          Save Profile
        </ActionButton>
      </form>

      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-4 h-4 text-[#6254F4]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              WebAuthn / Passkey Approval Channel
            </h2>
          </div>
          <span
            className={`meta-label px-3 py-1 rounded-full border ${
              user?.webauthnCredentialId
                ? "bg-[#36B88A]/12 border-[#36B88A]/30 text-[#1D855F]"
                : "bg-[#F8F8F8] border-[#E8E8EB] text-[#55545A]"
            }`}
          >
            {user?.webauthnCredentialId ? "ENROLLED" : "NOT ENROLLED"}
          </span>
        </div>

        <p className="text-xs text-[#55545A] leading-relaxed">
          Enroll a browser platform passkey (Touch ID / Windows Hello / hardware key) on
          localhost for owner approval ceremonies, or use Owner Password / Passkey Simulation.
        </p>

        <ActionButton
          variant="secondary"
          size="sm"
          loading={enrollingPasskey}
          onClick={handleEnrollPasskey}
        >
          <Fingerprint className="w-3.5 h-3.5 mr-1.5 inline" />
          {user?.webauthnCredentialId ? "Re-enroll Passkey" : "Enroll Browser Passkey"}
        </ActionButton>
      </div>

      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#6254F4]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Authentication Session
            </h2>
            <span className="meta-label px-2.5 py-0.5 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[#55545A]">
              {authProvider === "FIREBASE"
                ? signInProvider === "google.com"
                  ? "FIREBASE · GOOGLE"
                  : "FIREBASE AUTH"
                : authProvider === "SUPABASE"
                ? "SUPABASE AUTH"
                : authProvider === "DEMO"
                ? "DEMO SANDBOX"
                : firebaseConfigured
                ? "FIREBASE READY"
                : supabaseConfigured
                ? "SUPABASE READY"
                : "LOCAL FALLBACK"}
            </span>
          </div>
          <p className="text-xs text-[#55545A]">
            Signed in as <strong className="text-[#111111]">{user?.email}</strong>. Sign out to switch to another owner account.
          </p>
        </div>
        <ActionButton
          variant="secondary"
          size="sm"
          onClick={async () => {
            await signOut();
            router.push("/login");
          }}
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5 inline" />
          Sign Out / Switch Account
        </ActionButton>
      </div>

      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#111111]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Connected Web3 Owner Wallet
            </h2>
          </div>
          <p className="text-xs text-[#55545A]">
            Link a Base EOA or smart wallet via wagmi for on-chain identity binding.
          </p>
        </div>
        <Web3ConnectButton
          savedAddress={user?.connectedWeb3Address}
          onAddressSynced={() => refreshSession()}
        />
      </div>

      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#6254F4]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Authentication Session
            </h2>
            <span className="meta-label px-2.5 py-0.5 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[#55545A]">
              {authProvider === "FIREBASE"
                ? signInProvider === "google.com"
                  ? "FIREBASE · GOOGLE"
                  : "FIREBASE AUTH"
                : authProvider === "SUPABASE"
                ? "SUPABASE AUTH"
                : authProvider === "DEMO"
                ? "DEMO SANDBOX"
                : firebaseConfigured
                ? "FIREBASE READY"
                : supabaseConfigured
                ? "SUPABASE READY"
                : "LOCAL FALLBACK"}
            </span>
          </div>
          <p className="text-xs text-[#55545A]">
            Signed in as <strong className="text-[#111111]">{user?.email}</strong>. Sign out to switch to another owner account.
          </p>
        </div>
        <ActionButton
          variant="secondary"
          size="sm"
          onClick={async () => {
            await signOut();
            router.push("/login");
          }}
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5 inline" />
          Sign Out / Switch Account
        </ActionButton>
      </div>

      <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#F2B84B]" strokeWidth={1.8} />
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Sandbox State Management
            </h2>
          </div>
          <p className="text-xs text-[#55545A]">
            Restore the initial 4 Base agent wallets ($12,450.00 demo balance), policies, and
            03 pending approval requests.
          </p>
        </div>
        <ActionButton variant="danger" size="sm" loading={resetting} onClick={handleResetDemo}>
          <RotateCcw className="w-3.5 h-3.5 mr-1.5 inline" />
          Reset Sandbox Data
        </ActionButton>
      </div>
    </div>
  );
}
