"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, Cpu, Plus, CheckCircle2, Settings } from "lucide-react";

export function MobileNavigation({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname();

  const items = [
    { href: "/dashboard", label: "Wallet", icon: Wallet, match: (p: string) => p === "/dashboard" },
    {
      href: "/dashboard/wallets",
      label: "Agents",
      icon: Cpu,
      match: (p: string) => p.startsWith("/dashboard/wallets"),
    },
    {
      href: "/dashboard/transactions?propose=1",
      label: "Propose",
      icon: Plus,
      center: true,
      match: () => false,
    },
    {
      href: "/dashboard/approvals",
      label: "Approvals",
      icon: CheckCircle2,
      badge: pendingCount,
      match: (p: string) => p.startsWith("/dashboard/approvals"),
    },
    {
      href: "/dashboard/settings",
      label: "Settings",
      icon: Settings,
      match: (p: string) => p.startsWith("/dashboard/settings"),
    },
  ];

  return (
    <nav
      aria-label="Mobile wallet navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#1C1B23]/95 backdrop-blur-xl border-t border-white/[0.07] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-[68px] max-w-md mx-auto px-3 grid grid-cols-5 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);

          if (item.center) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label="New payment proposal"
                className="flex flex-col items-center justify-center -mt-5"
              >
                <span className="w-14 h-14 rounded-full bg-[#FFC52F] text-[#141318] flex items-center justify-center shadow-[0_10px_28px_-6px_rgba(255,197,47,0.65)] active:scale-95 transition-transform">
                  <Icon className="w-6 h-6" strokeWidth={2.2} />
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-1 py-1.5"
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-colors ${
                    active ? "text-[#FFC52F]" : "text-[#A6A4AE]"
                  }`}
                  strokeWidth={1.8}
                />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FFC52F] text-[#141318] font-mono-tabular text-[9.5px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10.5px] font-medium ${
                  active ? "text-white" : "text-[#A6A4AE]"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
