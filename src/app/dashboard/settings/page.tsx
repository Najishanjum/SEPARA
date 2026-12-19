"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Fingerprint,
  UserCheck,
  RotateCcw,
  Shield,
  Wallet,
  LogOut,
  Database,
  Gift,
  Copy,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

interface FullReferralData {
  referralCode: string;
  referralLink: string;
  referralCount: number;
  rewardThreshold: number;
  rewardsUnlocked: boolean;
  remainingForReward: number;
  referredBy: string | null;
  referrals: Array<{
    id: string;
    referredEmailMasked: string;
    referralCode: string;
    createdAt: string;
  }>;
  unlockedPerks: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
  }>;
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    user,
    referral,
    authProvider,
    signInProvider,
    supabaseConfigured,
    firebaseConfigured,
    refreshSession,
    signOut,
  } = useDashboard();
  const { toast } = useToast();

  const [draftName, setDraftName] = useState<string | null>(null);
  const name = draftName ?? user?.name ?? "";
  const [savingName, setSavingName] = useState(false);
  const [enrollingPasskey, setEnrollingPasskey] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [refData, setRefData] = useState<FullReferralData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/referrals")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.referralCode) {
          setRefData(json as FullReferralData);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [user?.id]);

  const refCount = refData?.referralCount ?? referral?.referralCount ?? 0;
  const refThreshold = refData?.rewardThreshold ?? referral?.rewardThreshold ?? 10;
  const refUnlocked = refData?.rewardsUnlocked ?? referral?.rewardsUnlocked ?? false;
  const refCode = refData?.referralCode ?? referral?.referralCode ?? "SEP-000000";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://separa.security";
  const refLink = refData?.referralLink ?? `${origin}/register?ref=${refCode}`;
  const refPercent = Math.min(100, Math.round((refCount / refThreshold) * 100));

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

      <div
        id="referrals"
        className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFC52F]/20 border border-[#FFC52F]/40 flex items-center justify-center text-[#141318]">
              <Gift className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#111111]">
                Referral Program &amp; Rewards
              </h2>
              <p className="text-xs text-[#55545A]">
                Share your unique referral number or link. Reach {refThreshold} referrals to unlock owner rewards.
              </p>
            </div>
          </div>

          <span
            className={`meta-label px-3 py-1 rounded-full border ${
              refUnlocked
                ? "bg-[#36B88A]/15 border-[#36B88A]/35 text-[#1D855F]"
                : "bg-[#FFC52F]/18 border-[#FFC52F]/45 text-[#8A6200]"
            }`}
          >
            {refUnlocked ? "REWARDS UNLOCKED" : `${refCount} / ${refThreshold} REFERRALS`}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="meta-label text-[#92929A]">YOUR UNIQUE REFERRAL NUMBER</p>
              <p className="font-mono-tabular text-lg font-bold text-[#111111] mt-1">
                {refCode}
              </p>
            </div>
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(refCode);
                toast({ title: `Copied referral code ${refCode}`, tone: "success" });
              }}
            >
              <Copy className="w-3.5 h-3.5 mr-1 inline" />
              Copy Code
            </ActionButton>
          </div>

          <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="meta-label text-[#92929A]">YOUR UNIQUE INVITE LINK</p>
              <p className="font-mono-tabular text-xs text-[#111111] truncate mt-1.5">
                {refLink}
              </p>
            </div>
            <ActionButton
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(refLink);
                toast({ title: "Copied unique referral link", tone: "success" });
              }}
            >
              <Copy className="w-3.5 h-3.5 mr-1 inline" />
              Copy Link
            </ActionButton>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#111111]">
              {refUnlocked
                ? "Milestone reached: All Referral Rewards Unlocked!"
                : `${Math.max(0, refThreshold - refCount)} more referred signups needed to unlock rewards`}
            </span>
            <span className="font-mono-tabular font-semibold text-[#111111]">
              {refCount} / {refThreshold}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white border border-[#E8E8EB] overflow-hidden">
            <div
              style={{ width: `${Math.max(refCount > 0 ? 6 : 0, refPercent)}%` }}
              className={`h-full rounded-full transition-all duration-500 ${
                refUnlocked ? "bg-[#36B88A]" : "bg-[#080808]"
              }`}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {(
            refData?.unlockedPerks ?? [
              {
                id: "multi_agent_25",
                title: "25 Scoped Agent Wallets",
                description: "Expand beyond starter vault limits with up to 25 isolated ERC-4337 agent accounts.",
                unlocked: refUnlocked,
              },
              {
                id: "priority_signer",
                title: "Priority Signer Throughput",
                description: "Dedicated low-latency policy evaluation & approval signing queue.",
                unlocked: refUnlocked,
              },
              {
                id: "multichain_guard",
                title: "Multichain Policy Guard Pro",
                description: "Cross-ecosystem spending rules across Base, Ethereum, Arbitrum, Optimism, and Polygon.",
                unlocked: refUnlocked,
              },
              {
                id: "hardware_quorum",
                title: "Multi-Owner Passkey Quorum",
                description: "Require multi-human WebAuthn sign-off for high-value treasury settlements.",
                unlocked: refUnlocked,
              },
            ]
          ).map((perk) => (
            <div
              key={perk.id}
              className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${
                perk.unlocked
                  ? "bg-[#36B88A]/8 border-[#36B88A]/30"
                  : "bg-[#F8F8F8]/60 border-[#E8E8EB]"
              }`}
            >
              {perk.unlocked ? (
                <CheckCircle2 className="w-4 h-4 text-[#1D855F] shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-4 h-4 text-[#92929A] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-semibold text-[#111111]">{perk.title}</p>
                <p className="text-[11px] text-[#55545A] mt-0.5 leading-relaxed">
                  {perk.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {refData && refData.referrals.length > 0 && (
          <div className="space-y-2">
            <p className="meta-label text-[#92929A]">REFERRED ACCOUNTS ({refData.referrals.length})</p>
            <div className="rounded-2xl border border-[#E8E8EB] divide-y divide-[#E8E8EB]">
              {refData.referrals.map((r) => (
                <div key={r.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-[#111111]">{r.referredEmailMasked}</span>
                  <span className="text-[#92929A]">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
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

      {user?.email === "demo@separa.security" && (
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
      )}
    </div>
  );
}
