"use client";

import React from "react";
import { motion } from "framer-motion";
import { KeyRound, Sliders, ShieldCheck } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";

const TRUST_CARDS = [
  {
    tag: "KEY ISOLATION",
    title: "Your agent never sees private keys.",
    body: "Signing credentials remain inside an isolated backend signer enclave. Prompt injection cannot read, export, or forge key material.",
    metric: "0 keys exposed",
    icon: KeyRound,
  },
  {
    tag: "POLICY ISOLATION",
    title: "Spending rules live outside the reasoning model.",
    body: "Allowlists, daily caps, contract targets, and operating hours execute deterministically on the policy server—never inside LLM memory.",
    metric: "10+ deterministic gates",
    icon: Sliders,
  },
  {
    tag: "APPROVAL ISOLATION",
    title: "Human authorization stays unreachable by the agent.",
    body: "High-value requests pause for independent owner authentication and are cryptographically bound to exact request payloads and nonces.",
    metric: "8 bound parameters",
    icon: ShieldCheck,
  },
];

export function TrustSection() {
  return (
    <section id="security" className="relative z-10 py-20 border-t border-[#E8E8EB]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16">
        <div className="max-w-2xl mb-12 space-y-3">
          <FadeIn>
            <span className="meta-label text-[#92929A]">SECURITY ARCHITECTURE</span>
          </FadeIn>
          <WordReveal
            text="Traditional wallet security isn't enough."
            as="h2"
            className="font-display font-extrabold text-[36px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A] leading-[1.65]">
              Shared keys turn prompt mistakes into treasury risk. SEPARA separates what
              proposes from what authorizes and signs.
            </p>
          </FadeIn>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {TRUST_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.tag}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                whileHover={{ y: -3 }}
                className="rounded-[20px] bg-white border border-[#E8E8EB] hover:border-[#D0D0D6] hover:shadow-[0_14px_34px_-16px_rgba(17,17,17,0.12)] p-6 flex flex-col justify-between gap-6 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#F8F8F8] border border-[#E8E8EB] flex items-center justify-center text-[#111111]">
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <span className="meta-label text-[#92929A]">{card.tag}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#111111] tracking-[-0.02em]">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#55545A] leading-[1.65]">{card.body}</p>
                </div>
                <div className="pt-4 border-t border-[#E8E8EB] font-mono-tabular text-xs font-semibold text-[#111111]">
                  {card.metric}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
