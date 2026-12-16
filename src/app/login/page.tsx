"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Shield, Lock, AlertCircle, Sparkles, Database } from "lucide-react";
import { WaveBackground } from "@/components/layout/WaveBackground";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { ActionButton } from "@/components/ui/buttons";
import { useToast } from "@/components/providers";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data && typeof data.supabaseConfigured === "boolean") {
          setSupabaseConfigured(data.supabaseConfigured);
        }
        const params = new URLSearchParams(window.location.search);
        const errParam = params.get("error");
        if (errParam) {
          setError(
            errParam === "missing_auth_code"
              ? "Verification link was missing a confirmation code. Please sign in or request a new link."
              : errParam
          );
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed.");
      toast({
        title:
          data.authProvider === "SUPABASE"
            ? "Signed in with Supabase Auth"
            : "Owner session verified",
        tone: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Demo login failed.");
      toast({
        title: "Signed into Demo Owner Sandbox",
        description: "Demo password for policy/approval tests: SeparaDemo2026!",
        tone: "info",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setDemoLoading(false);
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
          href="/register"
          className="text-xs font-medium text-[#55545A] hover:text-[#111111]"
        >
          Create owner account →
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 max-w-md w-full mx-auto my-10 rounded-[24px] bg-white border border-[#E8E8EB] p-8 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] space-y-6"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[#55545A] meta-label">
              <Lock className="w-3 h-3" />
              Human Owner Channel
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
            Sign in to SEPARA
          </h1>
          <p className="text-sm text-[#55545A]">
            Access isolated policy governance, human approvals, and signer controls.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-medium text-[#55545A]">
              Owner Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@company.com"
              className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-medium text-[#55545A]">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] px-3.5 text-sm text-[#111111]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#E96C75]/12 border border-[#E96C75]/35 p-3 text-xs text-[#C2414B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <ActionButton type="submit" className="w-full" loading={loading} withArrow>
            Authenticate Owner Session
          </ActionButton>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E8E8EB]" />
          <span className="px-3 meta-label text-[#92929A]">OR SANDBOX</span>
          <div className="flex-grow border-t border-[#E8E8EB]" />
        </div>

        <div className="rounded-2xl bg-[#141318] text-white p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#FFC52F] shrink-0 mt-0.5" />
            <div className="text-xs text-[#A6A4AE] leading-relaxed">
              Launch the pre-seeded interactive sandbox (<code className="text-white">demo@separa.security</code>) with 4 agents, Base wallets, and 03 pending human approvals.
            </div>
          </div>
          <ActionButton
            type="button"
            variant="wallet"
            className="w-full"
            loading={demoLoading}
            onClick={handleDemoLogin}
          >
            Enter Demo Owner Sandbox
          </ActionButton>
        </div>

        <p className="text-center text-xs text-[#92929A]">
          New to SEPARA?{" "}
          <Link href="/register" className="text-[#111111] font-semibold hover:underline">
            Register an owner account
          </Link>
        </p>
      </motion.div>

      <div className="relative z-10 flex items-center justify-center gap-2 text-xs text-[#92929A]">
        <Shield className="w-3.5 h-3.5 text-[#111111]" />
        <span>Agent API tokens cannot authenticate to this owner channel.</span>
      </div>
    </div>
  );
}
