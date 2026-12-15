"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function SeparaLogo({
  size = 30,
  showText = true,
  subtitle,
  dark = false,
  className,
}: {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  dark?: boolean;
  className?: string;
}) {
  const mainStroke = dark ? "#FFFFFF" : "#080808";
  const accentFill = dark ? "#FFC52F" : "#080808";

  return (
    <motion.div
      className={cn("inline-flex items-center gap-2.5 group select-none", className)}
      whileHover="hover"
      initial="rest"
    >
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Left separated pillar */}
          <motion.path
            d="M5 6.5C5 5.67157 5.67157 5 6.5 5H13.5V14.5L8.5 19.5V27H6.5C5.67157 27 5 26.3284 5 25.5V6.5Z"
            fill={mainStroke}
            variants={{
              rest: { x: 0 },
              hover: { x: -1.2, transition: { type: "spring", stiffness: 360, damping: 22 } },
            }}
          />
          {/* Right separated pillar */}
          <motion.path
            d="M27 25.5C27 26.3284 26.3284 27 25.5 27H18.5V17.5L23.5 12.5V5H25.5C26.3284 5 27 5.67157 27 6.5V25.5Z"
            fill={accentFill}
            variants={{
              rest: { x: 0 },
              hover: { x: 1.2, transition: { type: "spring", stiffness: 360, damping: 22 } },
            }}
          />
          {/* Isolated gate */}
          <motion.rect
            x="14.5"
            y="12.5"
            width="3"
            height="7"
            rx="1.2"
            fill={dark ? "#6254F4" : "#36B88A"}
            variants={{
              rest: { scaleY: 1 },
              hover: { scaleY: 1.3, transition: { duration: 0.2 } },
            }}
          />
        </svg>
      </div>

      {showText && (
        <div className="leading-none">
          <span
            className={cn(
              "font-display font-extrabold tracking-[-0.045em] text-[20px] block",
              dark ? "text-white" : "text-[#111111]"
            )}
          >
            SEPARA
          </span>
          {subtitle && (
            <span
              className={cn(
                "font-mono-tabular text-[9.5px] uppercase tracking-[0.12em] block mt-1",
                dark ? "text-[#A6A4AE]" : "text-[#92929A]"
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
