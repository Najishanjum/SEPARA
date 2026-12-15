"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { ActionButton } from "@/components/ui/buttons";

type DropdownKey = "product" | "security" | "developers" | null;

const DROPDOWNS: Record<
  Exclude<DropdownKey, null>,
  { title: string; href: string; desc: string }[]
> = {
  product: [
    {
      title: "Agent Wallets",
      href: "/dashboard/wallets",
      desc: "Scoped ERC-4337 accounts with instant pause and revoke controls.",
    },
    {
      title: "Policy Engine",
      href: "/dashboard/policies",
      desc: "Server-side limits, allowlists, and operating hour guardrails.",
    },
    {
      title: "Human Approvals",
      href: "/dashboard/approvals",
      desc: "Dark mobile-first approval ceremony bound to exact payloads.",
    },
  ],
  security: [
    {
      title: "Separation Architecture",
      href: "/#architecture",
      desc: "Keep reasoning models isolated from keys and owner approvals.",
    },
    {
      title: "Security Center",
      href: "/dashboard/security",
      desc: "Boundary health monitoring and instant Emergency Lock.",
    },
    {
      title: "Audit Logs",
      href: "/dashboard/audit",
      desc: "Hash-chained trail of intent, policy checks, and settlements.",
    },
  ],
  developers: [
    {
      title: "API & SDK",
      href: "/developers",
      desc: "Scoped PROPOSE_ONLY endpoints and MCP schemas.",
    },
    {
      title: "Manage Keys",
      href: "/dashboard/developers",
      desc: "Issue and test isolated agent API credentials.",
    },
  ],
};

export function MarketingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 h-[76px] transition-all duration-200 ${
        scrolled
          ? "bg-[#F8F8F8]/90 backdrop-blur-md border-b border-[#E8E8EB]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-[1380px] mx-auto h-full px-5 sm:px-8 lg:px-16 flex items-center justify-between">
        <Link href="/" aria-label="SEPARA Home">
          <SeparaLogo />
        </Link>

        {/* Center Nav */}
        <nav
          className="hidden lg:flex items-center gap-1"
          onMouseLeave={() => setOpenDropdown(null)}
        >
          {(
            [
              { id: "product", label: "Product", href: "/#product", hasMenu: true },
              { id: "security", label: "Security", href: "/#security", hasMenu: true },
              { id: "ecosystems", label: "Multichain", href: "/#ecosystems", hasMenu: false },
              { id: "developers", label: "Developers", href: "/developers", hasMenu: true },
              { id: "docs", label: "Documentation", href: "/developers#quickstart", hasMenu: false },
              { id: "pricing", label: "Pricing", href: "/#pricing", hasMenu: false },
            ] as const
          ).map((item) => (
            <div
              key={item.id}
              className="relative"
              onMouseEnter={() =>
                setOpenDropdown(item.hasMenu ? (item.id as DropdownKey) : null)
              }
            >
              <Link
                href={item.href}
                className="px-4 py-2 rounded-full text-[14px] font-medium text-[#55545A] hover:text-[#111111] hover:bg-white/80 inline-flex items-center gap-1 transition-colors"
              >
                <span>{item.label}</span>
                {item.hasMenu && (
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openDropdown === item.id ? "rotate-180 text-[#111111]" : ""
                    }`}
                  />
                )}
              </Link>

              <AnimatePresence>
                {item.hasMenu && openDropdown === item.id && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="absolute left-0 top-full pt-2 w-72 z-50"
                  >
                    <div className="rounded-2xl bg-white border border-[#E8E8EB] shadow-[0_20px_50px_-15px_rgba(17,17,17,0.16)] p-2 space-y-1">
                      {DROPDOWNS[item.id as Exclude<DropdownKey, null>].map((sub) => (
                        <Link
                          key={sub.title}
                          href={sub.href}
                          onClick={() => setOpenDropdown(null)}
                          className="block p-3 rounded-xl hover:bg-[#F8F8F8] transition-colors"
                        >
                          <p className="text-[13.5px] font-semibold text-[#111111]">
                            {sub.title}
                          </p>
                          <p className="text-xs text-[#55545A] mt-0.5 leading-snug">
                            {sub.desc}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-full text-[14px] font-medium text-[#55545A] hover:text-[#111111] transition-colors"
          >
            Login
          </Link>
          <Link href="/dashboard">
            <ActionButton size="sm" withArrow>
              Launch App
            </ActionButton>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded-full bg-white border border-[#E8E8EB] text-[#111111]"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#111111]/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white border-l border-[#E8E8EB] p-6 flex flex-col justify-between"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <SeparaLogo />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded-full text-[#55545A]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  {[
                    { label: "Product", href: "/#product" },
                    { label: "Security", href: "/#security" },
                    { label: "Architecture", href: "/#architecture" },
                    { label: "Developers", href: "/developers" },
                    { label: "Pricing", href: "/#pricing" },
                  ].map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="px-3.5 py-2.5 rounded-full text-sm font-medium text-[#55545A] hover:text-[#111111] hover:bg-[#F8F8F8]"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-6 border-t border-[#E8E8EB]">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="block">
                  <ActionButton variant="secondary" className="w-full">
                    Login
                  </ActionButton>
                </Link>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="block">
                  <ActionButton className="w-full" withArrow>
                    Launch App
                  </ActionButton>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
