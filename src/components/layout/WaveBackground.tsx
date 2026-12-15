"use client";

import React from "react";

/**
 * Subtle parallel flowing curved grey lines positioned toward the center and right
 * over a fine square grid, matching the reference fintech canvas.
 */
export function WaveBackground() {
  const curves = Array.from({ length: 16 }).map((_, i) => {
    const offset = i * 14;
    const yStart = 210 + offset * 0.45;
    const c1y = 60 + offset * 0.9;
    const c2y = 320 - offset * 0.55;
    const yEnd = 90 + offset * 0.85;
    return `M 160 ${yStart} C 480 ${c1y}, 860 ${c2y}, 1480 ${yEnd}`;
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8F8F8]"
    >
      <div className="absolute inset-0 separa-light-grid opacity-80" />
      <svg
        className="absolute right-0 top-0 w-full h-[560px] opacity-65"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="none"
      >
        {curves.map((d, idx) => (
          <path
            key={idx}
            d={d}
            stroke="rgba(17, 17, 17, 0.045)"
            strokeWidth="1.25"
            fill="none"
          />
        ))}
      </svg>
    </div>
  );
}
