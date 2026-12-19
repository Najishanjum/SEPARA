"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  CheckCircle2,
  Sliders,
  Shield,
  FileSearch,
  Terminal,
  BookOpen,
  Settings,
  HelpCircle,
  Globe,
} from "lucide-react";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { shortenAddress } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, referral, pendingApprovalsCount, signOut } = useDashboard();
  const [segment, setSegment] = useState<"OWNER" | "DEVELOPER">(
    pathname.startsWith("/dashboard/developers") ? "DEVELOPER" : "OWNER"
  );

  async function handleLogout() {
    await signOut();
    router.push("/login");
  }

  const navGroups = [
    {
      label: "MAIN",
      items: [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/dashboard/wallets", label: "Agent Wallets", icon: Wallet },
        { href: "/dashboard/multichain", label: "Multichain", icon: Globe },
        { href: "/dashboard/transactions", label: "Transactions", icon: ArrowLeftRight },
        {
          href: "/dashboard/approvals",
          label: "Approvals",
          icon: CheckCircle2,
          badge: pendingApprovalsCount,
        },
      ],
    },
    {
      label: "SECURITY",
      items: [
        { href: "/dashboard/policies", label: "Policy Engine", icon: Sliders },
        { href: "/dashboard/security", label: "Security Center", icon: Shield },
        { href: "/dashboard/audit", label: "Audit Logs", icon: FileSearch },
      ],
    },
    {
      label: "DEVELOPERS",
      items: [
        { href: "/dashboard/developers", label: "API & SDK", icon: Terminal },
        { href: "/developers", label: "Documentation", icon: BookOpen },
      ],
    },
  ];

  return (
    <aside className="hidden lg:flex flex-col justify-between w-[280px] shrink-0 bg-white border-r border-[#E8E8EB] h-screen sticky top-0 px-5 py-6 select-none overflow-y-auto">
      <div className="space-y-6">
        {/* Top Logo + Subtitle */}
        <Link href="/" className="block px-1">
          <SeparaLogo subtitle="AGENT SECURITY INFRASTRUCTURE" />
        </Link>

        {/* Segmented OWNER | DEVELOPER Switch */}
        <div className="grid grid-cols-2 rounded-full bg-[#F8F8F8] border border-[#E8E8EB] p-1">
          {(["OWNER", "DEVELOPER"] as const).map((mode) => {
            const active = segment === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setSegment(mode);
                  if (mode === "DEVELOPER") {
                    router.push("/dashboard/developers");
                  } else if (pathname.startsWith("/dashboard/developers")) {
                    router.push("/dashboard");
                  }
                }}
                className={`relative h-8 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                  active ? "text-white" : "text-[#55545A] hover:text-[#111111]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-segment"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#080808]"
                  />
                )}
                <span className="relative z-10">
                  {mode === "OWNER" ? "Owner" : "Developer"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Navigation Groups */}
        <div className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="meta-label text-[#92929A] px-3 pb-1">{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center justify-between w-full h-11 px-3.5 rounded-full text-[14px] font-medium transition-colors ${
                      active
                        ? "text-white"
                        : "text-[#55545A] hover:text-[#111111] hover:bg-[#F8F8F8]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#080808]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          active ? "text-white" : "text-[#92929A]"
                        }`}
                        strokeWidth={1.8}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span
                        className={`relative z-10 px-2 py-0.5 rounded-full font-mono-tabular text-[11px] font-medium ${
                          active
                            ? "bg-white/15 text-white"
                            : "bg-[#F8F8F8] text-[#111111] border border-[#E8E8EB]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom User & Wallet Summary matching Reference 3 */}
      <div className="space-y-3 pt-5 mt-5 border-t border-[#E8E8EB]">
        {user && (
          <>
            <div className="rounded-2xl border border-[#E8E8EB] bg-white p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#080808] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#111111] truncate">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-[#92929A] truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[11px] font-medium text-[#55545A] hover:text-[#111111] shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>

            <div className="rounded-2xl border border-[#E8E8EB] bg-[#F8F8F8]/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#92929A]">Owner wallet</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#1D855F]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#36B88A]" />
                  Connected
                </span>
              </div>
              <p className="font-mono-tabular text-[12px] font-medium text-[#111111] mt-0.5">
                {user.connectedWeb3Address
                  ? shortenAddress(user.connectedWeb3Address, 5)
                  : "No Web3 Wallet Linked"}
              </p>
            </div>

            {referral && (
              <Link
                href="/dashboard/settings#referrals"
                className="block rounded-2xl border border-[#E8E8EB] bg-white hover:border-[#111111]/30 px-3.5 py-2.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#111111]">
                    {referral.referralCode}
                  </span>
                  <span
                    className={`text-[10px] font-mono-tabular px-2 py-0.5 rounded-full ${
                      referral.rewardsUnlocked
                        ? "bg-[#36B88A]/15 text-[#1D855F] font-semibold"
                        : "bg-[#F8F8F8] text-[#55545A]"
                    }`}
                  >
                    {referral.rewardsUnlocked
                      ? "REWARDS UNLOCKED"
                      : `${referral.referralCount}/${referral.rewardThreshold} REFS`}
                  </span>
                </div>
              </Link>
            )}
          </>
        )}

        <div className="flex items-center gap-4 px-2 pt-1 text-[12px] text-[#92929A]">
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1 hover:text-[#111111] transition-colors"
          >
            <Settings className="w-3.5 h-3.5" strokeWidth={1.8} />
            Settings
          </Link>
          <Link
            href="/developers#quickstart"
            className="inline-flex items-center gap-1 hover:text-[#111111] transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.8} />
            Help &amp; Support
          </Link>
        </div>
      </div>
    </aside>
  );
}
