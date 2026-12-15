"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, Sparkles } from "lucide-react";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { ActionButton } from "@/components/ui/buttons";
import { WaveBackground } from "@/components/layout/WaveBackground";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { user, loadingUser, pendingApprovalsCount, refreshSession } = useDashboard();
  const [demoLoading, setDemoLoading] = useState(false);

  // Use dark #141318 mobile wallet canvas on mobile overview & mobile approvals
  const isMobileWalletCanvas =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/approvals");

  async function handleQuickDemo() {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      if (!res.ok) throw new Error("Failed to initialize demo sandbox.");
      toast({
        title: "Demo Owner Sandbox Ready",
        description: "Demo owner password: SeparaDemo2026!",
        tone: "success",
      });
      await refreshSession();
      router.refresh();
    } catch (err) {
      toast({
        title: "Sandbox initialization failed",
        description: err instanceof Error ? err.message : "Unknown error",
        tone: "error",
      });
    } finally {
      setDemoLoading(false);
    }
  }

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <SeparaLogo />
          <p className="meta-label text-[#92929A] animate-pulse">
            VERIFYING ISOLATED OWNER SESSION...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center p-6 relative overflow-hidden">
        <WaveBackground />
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-lg w-full rounded-[24px] bg-white border border-[#E8E8EB] p-8 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] space-y-6"
        >
          <div className="flex items-center justify-between">
            <SeparaLogo />
            <span className="meta-label px-3 py-1 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] text-[#55545A]">
              OWNER AUTH REQUIRED
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-[-0.045em] text-[#111111]">
              Enter SEPARA Control Plane
            </h1>
            <p className="text-sm text-[#55545A] leading-relaxed">
              Launch the pre-seeded interactive sandbox immediately, or sign in with an
              independent owner account. Agent credentials are never permitted here.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4 space-y-2 text-xs text-[#55545A]">
            <p className="font-semibold text-[#111111] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#6254F4]" />
              Pre-Seeded Demo Environment Includes:
            </p>
            <ul className="space-y-1 pl-6 list-disc">
              <li>4 Autonomous Agents &amp; Scoped Base Wallets ($12,450.00 demo balance)</li>
              <li>Live Policy Engine with version history &amp; recipient allowlists</li>
              <li>03 Pending Human Approvals ready for cryptographic binding</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <ActionButton
              className="flex-1"
              loading={demoLoading}
              onClick={handleQuickDemo}
              withArrow
            >
              Launch Demo Sandbox
            </ActionButton>
            <Link href="/login" className="flex-1">
              <ActionButton variant="secondary" className="w-full">
                Sign In / Register
              </ActionButton>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex relative ${
        isMobileWalletCanvas
          ? "bg-[#141318] lg:bg-[#F8F8F8]"
          : "bg-[#F8F8F8]"
      }`}
    >
      {/* Subtle Light Abstract Wave Background (Desktop) */}
      <div className="hidden lg:block">
        <WaveBackground />
      </div>

      {/* Fixed 280px White Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {user.globalEmergencyLock && (
          <div className="bg-[#E96C75]/12 border-b border-[#E96C75]/30 px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#C2414B] font-medium">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                EMERGENCY SPENDING LOCK ACTIVE — All autonomous agent payment proposals and
                signing operations are halted.
              </span>
            </div>
            <Link
              href="/dashboard/security"
              className="text-xs font-mono-tabular text-[#111111] underline shrink-0"
            >
              Manage Lock →
            </Link>
          </div>
        )}

        <Header />

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-16 py-6 lg:py-10 pb-28 lg:pb-14">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>

        {/* Fixed 5-icon Dark Mobile Bottom Navigation */}
        <MobileNavigation pendingCount={pendingApprovalsCount} />
      </div>
    </div>
  );
}
