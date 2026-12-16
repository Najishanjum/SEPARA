"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronRight, LogOut, RotateCcw, Settings } from "lucide-react";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";
import { NetworkSelectorDropdown } from "@/components/multichain/NetworkSelectorDropdown";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { useToast } from "@/components/providers";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/wallets": "Agent Wallets",
  "/dashboard/multichain": "Multichain Ecosystem",
  "/dashboard/transactions": "Transactions",
  "/dashboard/approvals": "Approvals",
  "/dashboard/policies": "Policy Engine",
  "/dashboard/security": "Security Center",
  "/dashboard/audit": "Audit Logs",
  "/dashboard/developers": "API & SDK",
  "/dashboard/settings": "Settings",
};

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const {
    user,
    pendingApprovalsCount,
    refreshSession,
    signOut,
  } = useDashboard();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[pathname] ?? "Control Plane";

  async function handleResetDemo() {
    const res = await fetch("/api/demo/reset", { method: "POST" });
    if (res.ok) {
      toast({ title: "Demo workspace reset to baseline", tone: "info" });
      await refreshSession();
      window.location.reload();
    }
  }

  return (
    <header className="hidden lg:flex sticky top-0 z-30 h-[72px] bg-[#F8F8F8]/80 backdrop-blur-md border-b border-[#E8E8EB] px-8 xl:px-16 items-center justify-between gap-4">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-2 text-[13px]">
        <Link href="/dashboard" className="text-[#92929A] hover:text-[#111111] transition-colors">
          SEPARA
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#92929A]" strokeWidth={1.8} />
        <span className="font-medium text-[#111111]">{pageTitle}</span>
      </div>

      {/* Right: Rounded white pills with thin borders */}
      <div className="flex items-center gap-2.5">
        {/* Interactive Multichain Network Selector Dropdown */}
        <NetworkSelectorDropdown />

        {/* Wallet Address Pill */}
        <Web3ConnectButton
          savedAddress={user?.connectedWeb3Address}
          onAddressSynced={() => refreshSession()}
        />

        {/* Notification Icon Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative w-9 h-9 rounded-full bg-white border border-[#E8E8EB] hover:border-[#111111]/30 flex items-center justify-center text-[#55545A] hover:text-[#111111] transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" strokeWidth={1.8} />
            {pendingApprovalsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FFC52F] text-[#141318] font-mono-tabular text-[10px] font-bold flex items-center justify-center">
                {pendingApprovalsCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-[#E8E8EB] shadow-[0_20px_50px_-15px_rgba(17,17,17,0.18)] p-4 z-50 space-y-2.5"
                >
                  <p className="meta-label text-[#92929A]">Authorization Queue</p>
                  {pendingApprovalsCount > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs text-[#111111] leading-relaxed">
                        You have{" "}
                        <strong>{pendingApprovalsCount} pending payment</strong> requests
                        waiting for independent human authorization.
                      </p>
                      <Link
                        href="/dashboard/approvals"
                        onClick={() => setNotifOpen(false)}
                        className="inline-block text-xs font-semibold text-[#6254F4] hover:underline"
                      >
                        Open Approval Center →
                      </Link>
                    </div>
                  ) : (
                    <p className="text-xs text-[#55545A]">
                      All autonomous proposals are resolved.
                    </p>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Avatar */}
        {user && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="w-9 h-9 rounded-full bg-[#080808] text-white font-display font-bold text-xs flex items-center justify-center border border-[#E8E8EB] cursor-pointer"
              aria-label="Profile options"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </button>

            <AnimatePresence>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E8E8EB] shadow-[0_20px_50px_-15px_rgba(17,17,17,0.18)] p-2 z-50 space-y-1"
                  >
                    <div className="px-3 py-2 border-b border-[#E8E8EB]">
                      <p className="text-xs font-semibold text-[#111111] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#92929A] truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/dashboard/settings"
                      onClick={() => setProfileOpen(false)}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-[#55545A] hover:text-[#111111] hover:bg-[#F8F8F8] flex items-center gap-2"
                    >
                      <Settings className="w-3.5 h-3.5" strokeWidth={1.8} />
                      Account Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleResetDemo();
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-[#55545A] hover:text-[#111111] hover:bg-[#F8F8F8] flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.8} />
                      Reset Demo Data
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileOpen(false);
                        await signOut();
                        router.push("/login");
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-[#C2414B] hover:bg-[#E96C75]/10 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" strokeWidth={1.8} />
                      Sign Out / Switch Account
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </header>
  );
}
