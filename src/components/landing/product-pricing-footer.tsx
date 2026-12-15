"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Wallet, Sliders, Fingerprint, FileSearch, Terminal, Shield, ArrowRight } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { SeparaLogo } from "@/components/ui/separa-logo";
import { ActionButton } from "@/components/ui/buttons";

const CAPABILITIES = [
  {
    title: "Agent Wallets",
    desc: "Provision Base ERC-4337 accounts with pause & revoke controls.",
    href: "/dashboard/wallets",
    icon: Wallet,
    initial: { opacity: 0, y: 24 },
  },
  {
    title: "Policy Engine",
    desc: "Transaction caps, daily limits, allowlists, and operating hours.",
    href: "/dashboard/policies",
    icon: Sliders,
    initial: { opacity: 0, x: 28 },
  },
  {
    title: "Approval Center",
    desc: "Mobile-first dark wallet approval flow bound to exact payloads.",
    href: "/dashboard/approvals",
    icon: Fingerprint,
    initial: { opacity: 0, scale: 0.94 },
  },
  {
    title: "Security Center",
    desc: "Real-time isolation invariants and instant Emergency Lock.",
    href: "/dashboard/security",
    icon: Shield,
    initial: { opacity: 0, x: -28 },
  },
  {
    title: "Audit Logs",
    desc: "Hash-chained chronological trail with one-click CSV export.",
    href: "/dashboard/audit",
    icon: FileSearch,
    initial: { opacity: 0, y: 24, filter: "blur(5px)" },
  },
  {
    title: "Developer Portal",
    desc: "Scoped PROPOSE_ONLY API keys, TypeScript SDK, and MCP schema.",
    href: "/developers",
    icon: Terminal,
    initial: { opacity: 0, scale: 0.95 },
  },
];

const PRICING = [
  {
    name: "Developer Sandbox",
    price: "$0",
    period: "/ month",
    desc: "Test permission-separated agent workflows locally or on Base Sepolia.",
    features: ["Up to 4 Agent Wallets", "Full Policy Engine & Version Diffs", "Simulated ERC-4337 Signer", "Scoped PROPOSE_ONLY API Keys"],
    cta: "Launch Sandbox",
    href: "/dashboard",
    highlighted: false,
  },
  {
    name: "Growth Infrastructure",
    price: "$249",
    period: "/ month",
    desc: "Production spending guardrails for autonomous treasury and procurement bots.",
    features: ["Unlimited Agent Wallets on Base", "WebAuthn / Passkey Approvals", "ERC-7715 Session Guards", "Webhook Approval Routing"],
    cta: "Start Free Trial",
    href: "/register",
    highlighted: true,
  },
  {
    name: "Institutional",
    price: "Custom",
    period: "",
    desc: "Dedicated MPC/HSM signing enclave and multi-owner quorum policies.",
    features: ["Multi-Owner M-of-N Quorum", "Dedicated Signer Enclave", "SOC2-Ready Audit Stream", "Custom Smart Account Modules"],
    cta: "Read Security Spec",
    href: "/developers",
    highlighted: false,
  },
];

export function ProductAndPricingSections() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      <section id="product" className="relative z-10 py-20 border-t border-[#E8E8EB]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <FadeIn>
                <span className="meta-label text-[#92929A]">CONTROL PLANE</span>
              </FadeIn>
              <WordReveal
                text="AI can propose. You remain in control."
                as="h2"
                className="font-display font-extrabold text-[36px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
              />
            </div>
            <Link href="/dashboard">
              <ActionButton withArrow>Open Console</ActionButton>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={cap.title}
                  initial={shouldReduceMotion ? false : cap.initial}
                  whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{
                    duration: 0.68,
                    delay: idx * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ y: -5, transition: { duration: 0.2, ease: "easeOut" } }}
                >
                  <Link
                    href={cap.href}
                    className="group h-full rounded-[20px] bg-white border border-[#E8E8EB] hover:border-[#CFCFD6] hover:shadow-[0_16px_40px_-18px_rgba(17,17,17,0.14)] p-6 transition-all flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#F8F8F8] group-hover:bg-[#EFEFF3] border border-[#E8E8EB] flex items-center justify-center text-[#111111] mb-4 transition-colors">
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#111111]">
                        {cap.title}
                      </h3>
                      <p className="text-sm text-[#55545A] mt-1.5 leading-relaxed">
                        {cap.desc}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                      <span>Open module</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="pricing" className="relative z-10 py-20 border-t border-[#E8E8EB]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16">
          <div className="max-w-2xl mb-12 space-y-2.5">
            <FadeIn>
              <span className="meta-label text-[#92929A]">PRICING</span>
            </FadeIn>
            <WordReveal
              text="Built for every stage of autonomy."
              as="h2"
              className="font-display font-extrabold text-[36px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PRICING.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-[24px] p-7 border flex flex-col justify-between ${
                  tier.highlighted
                    ? "bg-[#080808] text-white border-[#080808] shadow-[0_24px_56px_-20px_rgba(8,8,8,0.45)]"
                    : "bg-white text-[#111111] border-[#E8E8EB]"
                }`}
              >
                <div>
                  <h3 className="font-display text-xl font-bold">{tier.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold">{tier.price}</span>
                    <span
                      className={`text-xs ${
                        tier.highlighted ? "text-white/60" : "text-[#92929A]"
                      }`}
                    >
                      {tier.period}
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-2 leading-relaxed ${
                      tier.highlighted ? "text-white/75" : "text-[#55545A]"
                    }`}
                  >
                    {tier.desc}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-xs">
                        <Check
                          className={`w-4 h-4 shrink-0 ${
                            tier.highlighted ? "text-[#FFC52F]" : "text-[#36B88A]"
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href={tier.href} className="mt-8 block">
                  <ActionButton
                    variant={tier.highlighted ? "wallet" : "primary"}
                    className="w-full"
                    withArrow
                  >
                    {tier.cta}
                  </ActionButton>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[#E8E8EB] bg-white py-12">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <SeparaLogo />
            <p className="text-xs text-[#55545A]">
              One wallet. Every ecosystem. One independent security layer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#55545A]">
            <Link href="/#ecosystems" className="hover:text-[#111111]">
              Multichain
            </Link>
            <Link href="/#architecture" className="hover:text-[#111111]">
              Architecture
            </Link>
            <Link href="/developers" className="hover:text-[#111111]">
              Developers
            </Link>
            <Link href="/login" className="hover:text-[#111111]">
              Login
            </Link>
            <Link href="/dashboard" className="text-[#111111] font-semibold">
              Launch App →
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
