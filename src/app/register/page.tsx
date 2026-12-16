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

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [seedSandbox, setSeedSandbox] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.supabaseConfigured === "boolean") {
          setSupabaseConfigured(data.supabaseConfigured);
        }
      })
      .catch(() => null);
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, seedSandbox }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");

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
      setError(err instanceof Error ? err.message : "Registration failed.");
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
              We sent a verification link via Supabase Auth to{" "}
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
                {supabaseConfigured !== null && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono-tabular uppercase tracking-wider ${
                      supabaseConfigured
                        ? "bg-[#36B88A]/10 border-[#36B88A]/30 text-[#1D855F]"
                        : "bg-[#F2B84B]/12 border-[#F2B84B]/30 text-[#9A6B13]"
                    }`}
                  >
                    <Database className="w-3 h-3" />
                    {supabaseConfigured ? "Supabase Auth Live" : "Local / Fallback Auth"}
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

              <label className="flex items-start gap-2.5 rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedSandbox}
                  onChange={(e) => setSeedSandbox(e.target.checked)}
                  className="mt-0.5 accent-[#080808]"
                />
                <span className="text-xs text-[#55545A] leading-relaxed">
                  Initialize with starter demo agent wallets, allowlists, and sample approval
                  requests so I can test immediately.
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
