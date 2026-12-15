"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface WordRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  delay?: number;
  wordClassName?: string;
}

export function WordReveal({
  text,
  as: Tag = "h1",
  className,
  delay = 0,
  wordClassName,
}: WordRevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const lines = text.split("\n");

  if (shouldReduceMotion) {
    return (
      <Tag className={className}>
        {lines.map((line, i) => (
          <React.Fragment key={i}>
            {line}
            {i < lines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </Tag>
    );
  }

  let runningIndex = 0;

  return (
    <Tag className={cn("block", className)}>
      {lines.map((line, lineIdx) => {
        const words = line.trim().split(/\s+/).filter(Boolean);
        return (
          <span key={lineIdx} className="block">
            {words.map((word, wordIdx) => {
              const idx = runningIndex++;
              return (
                <motion.span
                  key={`${lineIdx}-${wordIdx}-${word}`}
                  initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{
                    duration: 0.55,
                    delay: delay + idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={cn("inline-block mr-[0.24em] last:mr-0", wordClassName)}
                >
                  {word}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
