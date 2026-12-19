"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheck, AlertCircle, MailCheck, Database } from "lucide-react";
import { WaveBackground } from "@/components/layout/WaveBackground";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { ActionButton } from "@/components/ui/buttons";
import { useToast } from "@/components/providers";
import {
  formatFirebaseAuthError,
  isFirebaseClientConfigured,
  signInWithFirebaseGoogle,
  signUpWithFirebaseEmail,
} from "@/lib/firebase/client";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [seedSandbox, setSeedSandbox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    firebaseConfigured: boolean;
    supabaseConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get("ref") || localStorage.getItem("separa_referral_code");
    if (refParam) {
      const normalized = refParam.trim().toUpperCase();
      localStorage.setItem("separa_referral_code", normalized);
      setTimeout(() => setReferralCode(normalized), 0);
    }

    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setAuthStatus({
            firebaseConfigured: Boolean(data.firebaseConfigured),
            supabaseConfigured: Boolean(data.supabaseConfigured),
          });
        }
      })
      .catch(() => null);
  }, []);

  async function completeFirebaseRegistration(idToken: string, displayName?: string | null) {
    const res = await fetch("/api/auth/firebase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        name: displayName || name || undefined,
        seedSandbox,
        referralCode: referralCode.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Firebase account provisioning failed.");
    localStorage.removeItem("separa_referral_code");
    toast({
      title: "Owner vault provisioned",
      description: seedSandbox
        ? "Seeded starter demo agent wallets and policies."
        : "Clean empty owner workspace initialized ($0.00 starting balance).",
      tone: "success",
    });
    router.push("/dashboard");
    router.refresh();
  }

  async function handleGoogleSignup() {
    setError(null);
    if (!isFirebaseClientConfigured()) {
      setError("Firebase Client SDK environment variables are not configured in this environment.");
      return;
    }
    setGoogleLoading(true);
    try {
      const { user, idToken } = await signInWithFirebaseGoogle();
      await completeFirebaseRegistration(idToken, user.displayName);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const useFirebase =
        isFirebaseClientConfigured() &&
        (authStatus === null || authStatus.firebaseConfigured);

      if (useFirebase) {
        const { user, idToken } = await signUpWithFirebaseEmail(email, password, name);
        await completeFirebaseRegistration(idToken, user.displayName || name);
        return;
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          seedSandbox,
          referralCode: referralCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");
      localStorage.removeItem("separa_referral_code");

      if (data.needsEmailVerification) {
        setVerificationSentTo(data.email || email);
        toast({
          title: "Verification email sent",
          description: "Check your inbox and click the confirmation link to continue.",
          tone: "info",
        });
        return;
      }

      toast({
        title: "Owner vault provisioned",
        description: seedSandbox
          ? "Seeded starter demo agent wallets and policies."
          : "Clean owner workspace initialized.",
        tone: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F8F8] flex flex-col justify-between p-6 relative overflow-hidden">
      <WaveBackground />
      <div className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link href="/">
          <SeparaLogo />
        </Link>
        <Link
          href="/login"
          className="text-xs font-medium text-[#55545A] hover:text-[#111111]"
        >
          Already registered? Sign in →
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 max-w-md w-full mx-auto my-10 rounded-[24px] bg-white border border-[#E8E8EB] p-8 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] space-y-6"
      >
        {verificationSentTo ? (
          <div className="space-y-4 py-2">
            <div className="w-11 h-11 rounded-2xl bg-[#36B88A]/12 border border-[#36B88A]/30 flex items-center justify-center text-[#1D855F]">
              <MailCheck className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.045em] text-[#111111]">
              Confirm your email address
            </h1>
            <p className="text-sm text-[#55545A] leading-relaxed">
              We sent a verification link to{" "}
              <strong className="text-[#111111]">{verificationSentTo}</strong>. Open the link in
              your inbox to activate your SEPARA Owner vault and enter the dashboard.
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <Link href="/login">
                <ActionButton className="w-full" withArrow>
                  Return to Sign In
                </ActionButton>
              </Link>
              <button
                type="button"
                onClick={() => setVerificationSentTo(null)}
                className="text-xs text-[#55545A] hover:text-[#111111] underline cursor-pointer py-1"
              >
                Use a different email
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[#55545A] meta-label">
                  <ShieldCheck className="w-3 h-3" />
                  Owner Provisioning
                </div>
                {authStatus !== null && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono-tabular uppercase tracking-wider ${
                      authStatus.firebaseConfigured
                        ? "bg-[#36B88A]/10 border-[#36B88A]/30 text-[#1D855F]"
                        : authStatus.supabaseConfigured
                        ? "bg-[#6254F4]/10 border-[#6254F4]/30 text-[#5243E8]"
                        : "bg-[#F2B84B]/12 border-[#F2B84B]/30 text-[#9A6B13]"
                    }`}
                  >
                    <Database className="w-3 h-3" />
                    {authStatus.firebaseConfigured
                      ? "Firebase Auth Live"
                      : authStatus.supabaseConfigured
                      ? "Supabase Auth Live"
                      : "Local / Fallback Auth"}
                  </div>
                )}
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-[-0.045em] text-[#111111]">
                Create Owner Account
              </h1>
              <p className="text-sm text-[#55545A]">
                Establish an isolated human governance account to control autonomous wallets.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
              disabled={googleLoading || loading}
              className="w-full h-11 rounded-full bg-[#F8F8F8] hover:bg-[#EFEFF2] border border-[#E8E8EB] text-sm font-medium text-[#111111] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <GoogleIcon />
              <span>{googleLoading ? "Connecting Google..." : "Continue with Google"}</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[#E8E8EB]" />
              <span className="px-3 meta-label text-[#92929A]">OR EMAIL</span>
              <div className="flex-grow border-t border-[#E8E8EB]" />
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="text-xs font-medium text-[#55545A]">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="text-xs font-medium text-[#55545A]">
                  Owner Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@company.com"
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="text-xs font-medium text-[#55545A]">
                  Owner Password (min 8 chars)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-ref" className="text-xs font-medium text-[#55545A]">
                  Referral Code / Number <span className="text-[#92929A]">(optional)</span>
                </label>
                <input
                  id="reg-ref"
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="SEP-123456"
                  className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 font-mono-tabular text-sm text-[#111111]"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedSandbox}
                  onChange={(e) => setSeedSandbox(e.target.checked)}
                  className="mt-0.5 accent-[#080808]"
                />
                <span className="text-xs text-[#55545A] leading-relaxed">
                  Load optional sample demo agent wallets instead of starting with a clean $0.00 empty vault.
                </span>
              </label>

              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-[#E96C75]/12 border border-[#E96C75]/35 p-3 text-xs text-[#C2414B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <ActionButton type="submit" className="w-full" loading={loading} withArrow>
                Create Owner Account
              </ActionButton>
            </form>
          </>
        )}
      </motion.div>

      <div className="relative z-10 text-center text-xs text-[#92929A]">
        AI can propose. You remain in control.
      </div>
    </div>
  );
}
