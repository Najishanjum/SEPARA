"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, KeyRound, Ban } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { Web3ConnectButton } from "@/components/ui/web3-connect-button";

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredLayer, setHoveredLayer] = useState<string | null>(null);

  return (
    <section className="relative pt-32 pb-20 lg:pt-36 lg:pb-24 overflow-hidden">
      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <FadeIn delay={0.08}>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
                <span className="w-2 h-2 rounded-full bg-[#36B88A]" />
                PERMISSION-SEPARATED AGENT WALLET
              </span>
            </FadeIn>

            <WordReveal
              text={"Your agent can think.\nYou stay in control."}
              as="h1"
              className="font-display font-extrabold text-[42px] sm:text-[56px] xl:text-[72px] tracking-[-0.065em] leading-[0.98] text-[#111111]"
            />

            <FadeIn delay={0.3}>
              <p className="text-[15.5px] sm:text-[17px] text-[#55545A] leading-[1.65] max-w-xl">
                Give autonomous agents the ability to propose payments while keeping private
                keys, spending policies, and independent human approvals completely isolated.
              </p>
            </FadeIn>

            <FadeIn delay={0.38} className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/dashboard">
                <ActionButton size="lg" withArrow>
                  Launch Dashboard
                </ActionButton>
              </Link>
              <Web3ConnectButton variant="primary" />
              <Link href="#architecture">
                <ActionButton variant="secondary" size="lg">
                  Explore Architecture
                </ActionButton>
              </Link>
            </FadeIn>

            <FadeIn delay={0.44}>
              <p className="font-mono-tabular text-xs text-[#92929A] pt-1">
                Built for ERC-4337 · ERC-7715 · Multichain EVM · USDC · Base
              </p>
            </FadeIn>
          </div>

          {/* Right Centerpiece: 5-Step Sequential Animated Security Architecture */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94, y: 30 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            {/* Subtle floating wrapper after entrance */}
            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1.8 }}
              className="rounded-[28px] bg-[#141318] text-white p-6 sm:p-7 shadow-[0_32px_90px_-24px_rgba(20,19,24,0.55)] border border-white/[0.08] space-y-5"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="meta-label text-[#A6A4AE]">MAIN AGENT TREASURY</span>
                  <p className="font-mono-tabular text-[34px] font-semibold tracking-[-0.03em] text-white mt-0.5">
                    12,450.00 <span className="text-sm text-[#FFC52F]">USDC</span>
                  </p>
                </div>
                <motion.span
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.85 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, delay: 1.25 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#36B88A]/15 border border-[#36B88A]/35 text-[#36B88A] font-mono-tabular text-[11px]"
                >
                  <motion.span
                    initial={shouldReduceMotion ? false : { scale: 0.6, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.45, delay: 1.3 }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </motion.span>
                  PROTECTED
                </motion.span>
              </div>

              {/* 3 Sequential Security Boundary Cards */}
              <div className="space-y-[-12px]">
                {/* STEP 2: Yellow Owner Authorization Card */}
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? false
                      : { x: -50, y: 25, opacity: 0, scale: 0.96 }
                  }
                  whileInView={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.65, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                  onMouseEnter={() => setHoveredLayer("owner")}
                  onMouseLeave={() => setHoveredLayer(null)}
                  className={`relative z-10 rounded-[22px] bg-[#FFC52F] text-[#141318] p-5 pb-7 border transition-all cursor-default ${
                    hoveredLayer === "owner"
                      ? "border-white shadow-[0_18px_40px_-10px_rgba(255,197,47,0.4)]"
                      : "border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="meta-label text-[#141318]/75">
                      01 · OWNER AUTHORIZATION
                    </span>
                    <motion.div
                      initial={shouldReduceMotion ? false : { rotate: -25, opacity: 0 }}
                      whileInView={{ rotate: 0, opacity: 1 }}
                      viewport={{ once: true, amount: "some" }}
                      transition={{ duration: 0.5, delay: 1.25 }}
                    >
                      <KeyRound className="w-4 h-4 text-[#141318]" />
                    </motion.div>
                  </div>
                  <p className="font-display text-lg font-bold tracking-[-0.02em] mt-2">
                    Keys &amp; Policy Control
                  </p>
                  <p className="text-xs text-[#141318]/80 mt-0.5">
                    Independent owner channel · Unreachable by AI agent
                  </p>
                </motion.div>

                {/* STEP 3: Violet Policy & Approval Gate Card */}
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? false
                      : { x: 50, y: 30, opacity: 0, scale: 0.96 }
                  }
                  whileInView={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.65, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                  onMouseEnter={() => setHoveredLayer("policy")}
                  onMouseLeave={() => setHoveredLayer(null)}
                  className={`relative z-20 rounded-[22px] bg-[#6254F4] text-white p-5 pb-7 shadow-lg border transition-all cursor-default ${
                    hoveredLayer === "policy"
                      ? "border-white/70 shadow-[0_20px_44px_-12px_rgba(98,84,244,0.6)]"
                      : "border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="meta-label text-white/75">
                      02 · POLICY &amp; APPROVAL GATE
                    </span>
                    {/* Animated circular check SVG */}
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <motion.circle
                        cx="10"
                        cy="10"
                        r="8"
                        stroke="white"
                        strokeWidth="1.6"
                        initial={shouldReduceMotion ? false : { pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.5, delay: 1.32 }}
                      />
                      <motion.path
                        d="M6.5 10.2L8.9 12.6L13.8 7.6"
                        stroke="white"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={shouldReduceMotion ? false : { pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.4, delay: 1.5 }}
                      />
                    </svg>
                  </div>
                  <p className="font-display text-lg font-bold tracking-[-0.02em] mt-2">
                    Deterministic Rules Engine
                  </p>
                  <p className="text-xs text-white/85 mt-0.5">
                    Allowlists, daily caps &amp; cryptographic payload binding
                  </p>
                </motion.div>

                {/* STEP 4: White Agent Proposal Runtime Card */}
                <motion.div
                  initial={shouldReduceMotion ? false : { y: 45, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.65, delay: 1.02, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                  onMouseEnter={() => setHoveredLayer("agent")}
                  onMouseLeave={() => setHoveredLayer(null)}
                  className={`relative z-30 rounded-[22px] bg-white text-[#111111] p-5 shadow-xl border transition-all cursor-default ${
                    hoveredLayer === "agent"
                      ? "border-[#111111] shadow-[0_24px_48px_-14px_rgba(0,0,0,0.45)]"
                      : "border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="meta-label text-[#92929A]">
                      03 · AGENT PROPOSAL RUNTIME
                    </span>
                    <motion.span
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : { opacity: [0.85, 1, 0.85], scale: [1, 1.03, 1] }
                      }
                      transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                      className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#C2414B] bg-[#E96C75]/12 px-2.5 py-0.5 rounded-full"
                    >
                      <Ban className="w-3 h-3" />
                      NO KEY ACCESS
                    </motion.span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                    <div>
                      <span className="text-[#92929A]">Access:</span>{" "}
                      <strong className="text-[#111111]">Propose Only</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[#92929A]">Policy Edits:</span>{" "}
                      <strong className="text-[#C2414B]">Blocked</strong>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
