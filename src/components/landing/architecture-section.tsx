"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Cpu, Send, Sliders, Fingerprint, KeyRound, Blocks, Ban } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";

const ARCH_LAYERS = [
  {
    id: "reasoning",
    title: "Agent / Reasoning Layer",
    subtitle: "LLM Runtime & Tool Calls",
    boundary: "Boundary 01 — Untrusted Execution Zone",
    description:
      "Autonomous agents submit structured payment proposals via scoped PROPOSE_ONLY API keys and read sanitized status outcomes.",
    permissions: ["Submit PaymentProposal JSON", "Poll proposal status by Request ID"],
    blocked: ["Private keys & signing material", "Policy edits", "Approval tokens"],
  },
  {
    id: "policy",
    title: "Policy & Approval Engine",
    subtitle: "Proposal API · Rules · Owner Channel",
    boundary: "Boundary 02 — Isolated Governance Zone",
    description:
      "Evaluates 10+ deterministic checks on the server. Proposals above threshold pause for independent owner authentication and cryptographic binding.",
    permissions: ["Evaluate fail-closed policy rules", "Bind approval to canonical SHA-256"],
    blocked: ["Agent access to policy mutations", "Modifiable pending payloads"],
  },
  {
    id: "signing",
    title: "Signing Layer",
    subtitle: "Secure Signer Enclave",
    boundary: "Boundary 03 — Signer Verification Zone",
    description:
      "Re-checks policy version, expiration, emergency lock, and HMAC approval binding immediately before signing. Fails closed on any drift.",
    permissions: ["Verify fresh policy & approval digest", "Sign authorized UserOperation"],
    blocked: ["Direct agent invocation", "Stale or expired approvals"],
  },
  {
    id: "onchain",
    title: "On-chain Execution",
    subtitle: "ERC-4337 · ERC-7715 · Base",
    boundary: "Boundary 04 — Verifiable Ledger",
    description:
      "Executes policy-approved USDC and ETH transfers on Base and logs immutable transaction references to the hash-chained audit trail.",
    permissions: ["Bounded Base smart account execution", "Verifiable txHash audit trail"],
    blocked: ["Unbounded wallet drains", "Duplicate nonce replay"],
  },
];

const PIPELINE_NODES = [
  { id: "agent", label: "Agent", layerId: "reasoning", icon: Cpu },
  { id: "proposal", label: "Proposal API", layerId: "policy", icon: Send },
  { id: "policy", label: "Policy Engine", layerId: "policy", icon: Sliders },
  { id: "approval", label: "Human Approval", layerId: "policy", icon: Fingerprint },
  { id: "signer", label: "Secure Signer", layerId: "signing", icon: KeyRound },
  { id: "chain", label: "Blockchain", layerId: "onchain", icon: Blocks },
];

export function ArchitectureSection() {
  const [activeLayerId, setActiveLayerId] = useState("policy");
  const activeLayer = ARCH_LAYERS.find((l) => l.id === activeLayerId) ?? ARCH_LAYERS[1];

  return (
    <section id="architecture" className="relative z-10 py-20 border-t border-[#E8E8EB]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16">
        <div className="max-w-2xl mb-12 space-y-3">
          <FadeIn>
            <span className="meta-label text-[#92929A]">INTERACTIVE ARCHITECTURE</span>
          </FadeIn>
          <WordReveal
            text="Security through separation."
            as="h2"
            className="font-display font-extrabold text-[36px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
          />
          <FadeIn delay={0.2}>
            <p className="text-[15.5px] text-[#55545A]">
              Hover or select any layer to inspect its security boundary and isolated
              channels.
            </p>
          </FadeIn>
        </div>

        {/* Pipeline Strip */}
        <div className="rounded-[24px] bg-white border border-[#E8E8EB] p-6 mb-6 overflow-x-auto">
          <div className="min-w-[760px] space-y-5">
            <div className="grid grid-cols-6">
              <div className="col-span-4 flex items-center justify-center px-6">
                <div className="w-full flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#E96C75]" />
                  <div className="flex-1 border-t border-dashed border-[#E96C75] relative mx-2">
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#141318] text-white font-mono-tabular text-[10px] tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Ban className="w-3 h-3 text-[#E96C75]" />
                      ACCESS DENIED — ISOLATED CHANNEL
                    </span>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-[#E96C75]" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-3 pt-2">
              {PIPELINE_NODES.map((node, idx) => {
                const Icon = node.icon;
                const selected = activeLayerId === node.layerId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onMouseEnter={() => setActiveLayerId(node.layerId)}
                    onClick={() => setActiveLayerId(node.layerId)}
                    className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer ${
                      selected
                        ? "bg-[#080808] border-[#080808] text-white"
                        : "bg-[#F8F8F8] border-[#E8E8EB] text-[#111111] hover:border-[#D0D0D6]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Icon
                        className={`w-4 h-4 ${selected ? "text-[#FFC52F]" : "text-[#55545A]"}`}
                        strokeWidth={1.8}
                      />
                      <span
                        className={`font-mono-tabular text-[10px] ${
                          selected ? "text-white/60" : "text-[#92929A]"
                        }`}
                      >
                        0{idx + 1}
                      </span>
                    </div>
                    <p className="text-xs font-semibold">{node.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Layer Cards + Dark Inspector */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2.5">
            {ARCH_LAYERS.map((layer, idx) => {
              const selected = layer.id === activeLayerId;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onMouseEnter={() => setActiveLayerId(layer.id)}
                  onClick={() => setActiveLayerId(layer.id)}
                  className={`w-full text-left rounded-[20px] p-4 border transition-all cursor-pointer ${
                    selected
                      ? "bg-[#080808] border-[#080808] text-white"
                      : "bg-white border-[#E8E8EB] text-[#111111] hover:border-[#D0D0D6]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`meta-label ${
                        selected ? "text-[#FFC52F]" : "text-[#92929A]"
                      }`}
                    >
                      Layer 0{idx + 1}
                    </span>
                  </div>
                  <p className="font-display text-lg font-bold mt-1">{layer.title}</p>
                  <p
                    className={`text-xs mt-0.5 ${
                      selected ? "text-white/70" : "text-[#55545A]"
                    }`}
                  >
                    {layer.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <motion.div
            key={activeLayer.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:col-span-7 rounded-[24px] bg-[#141318] text-white p-7 space-y-6"
          >
            <div className="pb-4 border-b border-white/10">
              <p className="meta-label text-[#FFC52F]">{activeLayer.boundary}</p>
              <h3 className="font-display text-2xl font-bold mt-1">{activeLayer.title}</h3>
            </div>
            <p className="text-sm text-[#A6A4AE] leading-relaxed">
              {activeLayer.description}
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#1C1B23] border border-white/[0.07] p-4 space-y-2">
                <p className="meta-label text-[#36B88A]">Permitted</p>
                {activeLayer.permissions.map((p) => (
                  <p key={p} className="text-xs text-white">
                    • {p}
                  </p>
                ))}
              </div>
              <div className="rounded-2xl bg-[#1C1B23] border border-white/[0.07] p-4 space-y-2">
                <p className="meta-label text-[#E96C75]">Blocked</p>
                {activeLayer.blocked.map((b) => (
                  <p key={b} className="text-xs text-[#A6A4AE]">
                    • {b}
                  </p>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
