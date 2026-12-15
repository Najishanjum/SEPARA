"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { WaveBackground } from "@/components/layout/WaveBackground";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { useDashboard } from "@/components/dashboard/dashboard-context";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loadingUser, pendingApprovalsCount } = useDashboard();

  const isMobileWalletCanvas =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/approvals");

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <SeparaLogo />
          <p className="meta-label text-[#92929A] animate-pulse">
            LOADING SEPARA DEMO WORKSPACE...
          </p>
        </div>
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
        {user?.email === "demo@separa.security" && (
          <div className="bg-[#141318] text-white px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#FFC52F] text-[#141318] font-mono-tabular text-[10px] font-bold">
                DEMO ACCOUNT
              </span>
              <span className="text-[#A6A4AE]">
                Viewing pre-seeded sandbox (<code className="text-white">demo@separa.security</code> · password:{" "}
                <code className="text-[#FFC52F]">SeparaDemo2026!</code>).
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/login" className="text-white hover:underline font-medium">
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-2.5 py-0.5 rounded-full bg-white text-[#111111] font-medium hover:bg-[#F8F8F8]"
              >
                Create Account
              </Link>
            </div>
          </div>
        )}

        {user?.globalEmergencyLock && (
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
