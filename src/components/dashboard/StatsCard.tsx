"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";

export type CardEntrance = "left" | "bottom" | "right" | "scale";

const ENTRANCE_INITIAL: Record<CardEntrance, Record<string, number>> = {
  left: { opacity: 0, x: -28 },
  bottom: { opacity: 0, y: 28 },
  right: { opacity: 0, x: 28 },
  scale: { opacity: 0, scale: 0.92 },
};

export function StatsCard({
  label,
  numericValue,
  prefix = "",
  suffix = "",
  decimals = 0,
  minIntegers = 1,
  replayKey,
  description,
  icon: Icon,
  href,
  delay = 0,
  entrance = "bottom",
}: {
  label: string;
  numericValue: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  minIntegers?: number;
  replayKey?: string | number;
  description: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  href?: string;
  delay?: number;
  entrance?: CardEntrance;
}) {
  const shouldReduceMotion = useReducedMotion();

  const card = (
    <motion.div
      initial={shouldReduceMotion ? false : ENTRANCE_INITIAL[entrance]}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={
        shouldReduceMotion ? undefined : { y: -4, transition: { duration: 0.2, ease: "easeOut" } }
      }
      className="group rounded-[20px] bg-white border border-[#E8E8EB] hover:border-[#C8C8D0] hover:shadow-[0_16px_38px_-16px_rgba(17,17,17,0.14)] p-6 flex flex-col justify-between gap-5 transition-all"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13.5px] font-medium text-[#55545A]">{label}</span>
        <div className="w-10 h-10 rounded-xl bg-[#F8F8F8] group-hover:bg-[#ECECF0] border border-[#E8E8EB] flex items-center justify-center text-[#111111] transition-colors">
          <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[30px] sm:text-[34px] font-semibold text-[#111111] tracking-[-0.03em] leading-none">
            <AnimatedNumber
              value={numericValue}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
              minIntegers={minIntegers}
              replayKey={replayKey}
              duration={1550}
            />
          </p>
          {href && (
            <ArrowUpRight
              className="w-4 h-4 text-[#92929A] group-hover:text-[#111111] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
              strokeWidth={1.8}
            />
          )}
        </div>
        <p className="text-xs text-[#92929A]">{description}</p>
      </div>
    </motion.div>
  );

  return href ? <Link href={href}>{card}</Link> : card;
}
