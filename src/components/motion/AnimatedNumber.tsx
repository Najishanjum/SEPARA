"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export interface AnimatedNumberProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  minIntegers?: number;
  locale?: string;
  replayKey?: string | number;
  className?: string;
}

export function AnimatedNumber({
  value,
  duration = 1550,
  prefix = "",
  suffix = "",
  decimals = 0,
  minIntegers = 1,
  locale = "en-US",
  replayKey,
  className = "",
}: AnimatedNumberProps) {
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(shouldReduceMotion ? value : 0);
  const prevValueRef = useRef<number>(0);
  const lastReplayKeyRef = useRef<string | number | undefined>(replayKey);

  useEffect(() => {
    if (shouldReduceMotion) {
      prevValueRef.current = value;
      return;
    }

    const isReplay = replayKey !== lastReplayKeyRef.current;
    if (isReplay) {
      lastReplayKeyRef.current = replayKey;
      prevValueRef.current = 0;
    }

    const startVal = prevValueRef.current;
    const endVal = Number.isFinite(value) ? value : 0;
    let frameId = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOutExpo(progress);
      const current = startVal + (endVal - startVal) * eased;
      setDisplay(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
        prevValueRef.current = endVal;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration, replayKey, shouldReduceMotion]);

  const shownValue = shouldReduceMotion ? value : display;
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    minimumIntegerDigits: minIntegers,
  }).format(shownValue);

  return (
    <span className={`font-mono-tabular ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
