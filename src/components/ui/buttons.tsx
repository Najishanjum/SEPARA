"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActionButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: "primary" | "wallet" | "secondary" | "secondaryDark" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  withArrow?: boolean;
  children: React.ReactNode;
}

export function ActionButton({
  variant = "primary",
  size = "md",
  loading = false,
  withArrow = false,
  disabled,
  className,
  children,
  ...props
}: ActionButtonProps) {
  const isDisabled = disabled || loading;

  const variants = {
    primary:
      "bg-[#080808] text-white font-medium hover:bg-[#282828] shadow-[0_6px_18px_-8px_rgba(8,8,8,0.45)]",
    wallet:
      "bg-[#FFC52F] text-[#141318] font-semibold hover:bg-[#ffd054] shadow-[0_8px_22px_-8px_rgba(255,197,47,0.5)]",
    secondary:
      "bg-white text-[#111111] font-medium border border-[#E8E8EB] hover:bg-[#F8F8F8] hover:border-[#D4D4D9]",
    secondaryDark:
      "bg-[#25242D] text-white font-medium border border-white/[0.08] hover:bg-[#302F38]",
    danger:
      "bg-[#E96C75]/12 text-[#C83E4A] font-medium border border-[#E96C75]/35 hover:bg-[#E96C75]/20",
    ghost:
      "bg-transparent text-[#55545A] font-medium hover:text-[#111111] hover:bg-[#111111]/[0.04]",
  };

  const sizes = {
    sm: "h-9 px-4 text-[13px] rounded-full gap-1.5",
    md: "h-[46px] px-[22px] text-[14px] rounded-full gap-2",
    lg: "h-[50px] px-[26px] text-[14.5px] rounded-full gap-2",
  };

  return (
    <motion.button
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      disabled={isDisabled}
      className={cn(
        "group inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808]/40 focus-visible:ring-offset-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      <span>{children}</span>
      {withArrow && !loading && (
        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
      )}
    </motion.button>
  );
}
