"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";

export const AUTHORIZATION_STEPS = [
  "Validate payment request.",
  "Verify current policy.",
  "Confirm owner authorization.",
  "Bind approval to transaction.",
  "Verify signer permission.",
  "Submit transaction.",
  "Record audit event.",
];

export function ApprovalTimeline({ activeStep }: { activeStep: number }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="meta-label text-[#FFC52F]">SCREEN 02 · ISOLATED CEREMONY</p>
        <h3 className="font-display text-2xl font-bold text-white tracking-[-0.04em]">
          Payment authorization
        </h3>
        <p className="text-xs text-[#A6A4AE]">
          Verifying policy invariants and cryptographically binding your approval...
        </p>
      </div>

      <div className="rounded-[24px] bg-[#1C1B23] border border-white/[0.07] p-5 space-y-3.5">
        {AUTHORIZATION_STEPS.map((label, idx) => {
          const completed = idx < activeStep;
          const current = idx === activeStep;

          return (
            <motion.div
              key={label}
              initial={{ opacity: 0.4, x: -6 }}
              animate={{
                opacity: completed || current ? 1 : 0.45,
                x: 0,
              }}
              transition={{ duration: 0.25 }}
              className="flex items-center gap-3.5"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  completed
                    ? "bg-[#FFC52F] text-[#141318]"
                    : current
                    ? "bg-[#25242D] border border-[#FFC52F] text-[#FFC52F]"
                    : "bg-[#25242D] border border-white/10 text-[#A6A4AE]"
                }`}
              >
                {completed ? (
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                ) : current ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span className="font-mono-tabular text-[10px]">{idx + 1}</span>
                )}
              </div>
              <span
                className={`text-sm font-medium ${
                  completed
                    ? "text-white"
                    : current
                    ? "text-[#FFC52F]"
                    : "text-[#A6A4AE]"
                }`}
              >
                {label}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
