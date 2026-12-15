"use client";

import React from "react";

export function BlockchainLogo({
  chainId,
  size = 32,
}: {
  chainId: string;
  size?: number;
}) {
  switch (chainId) {
    case "ethereum":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#EDF0FA" />
          <path d="M16 5L9.5 16.2L16 20L22.5 16.2L16 5Z" fill="#627EEA" />
          <path d="M16 5V20L22.5 16.2L16 5Z" fill="#465FD1" />
          <path d="M16 21.3L9.5 17.5L16 27L22.5 17.5L16 21.3Z" fill="#627EEA" />
          <path d="M16 21.3V27L22.5 17.5L16 21.3Z" fill="#3B51B8" />
        </svg>
      );
    case "base":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0052FF" />
          <path
            d="M16 7.5C11.3 7.5 7.5 11.3 7.5 16C7.5 20.7 11.3 24.5 16 24.5C20.2 24.5 23.7 21.4 24.4 17.3H15.2V14.7H24.4C23.7 10.6 20.2 7.5 16 7.5Z"
            fill="white"
          />
        </svg>
      );
    case "arbitrum":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#1B2A3E" />
          <path d="M16 6.5L24.5 11.4V20.6L16 25.5L7.5 20.6V11.4L16 6.5Z" stroke="#28A0F0" strokeWidth="1.8" />
          <path d="M12.5 20.5L16 12L19.5 20.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17.8 18.5L20.5 21.5" stroke="#28A0F0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "optimism":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#FF0420" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill="white"
            fontSize="11"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            OP
          </text>
        </svg>
      );
    case "polygon":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#8247E5" />
          <path
            d="M20.5 12.2L17.4 10.4C16.8 10.1 16 10.1 15.4 10.4L12.3 12.2C11.7 12.5 11.3 13.2 11.3 13.9V17.4C11.3 18.1 11.7 18.8 12.3 19.1L15.4 20.9C16 21.2 16.8 21.2 17.4 20.9L20.5 19.1C21.1 18.8 21.5 18.1 21.5 17.4V13.9C21.5 13.2 21.1 12.5 20.5 12.2Z"
            stroke="white"
            strokeWidth="2.2"
          />
        </svg>
      );
    case "bsc":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#181A20" />
          <path d="M16 8L19.2 11.2L13.6 16.8L10.4 13.6L16 8Z" fill="#F0B90B" />
          <path d="M21.6 13.6L24.8 16.8L16 25.6L12.8 22.4L21.6 13.6Z" fill="#F0B90B" />
          <path d="M7.2 16.8L10.4 13.6L13.6 16.8L10.4 20L7.2 16.8Z" fill="#F0B90B" />
          <path d="M16 14.4L19.2 17.6L16 20.8L12.8 17.6L16 14.4Z" fill="#F0B90B" />
        </svg>
      );
    case "avalanche":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#E84142" />
          <path d="M16 8.5L22.5 21H17.8L15.8 16.8L13.5 21H9.5L16 8.5Z" fill="white" />
          <path d="M20.2 21L22.4 16.8L24.5 21H20.2Z" fill="white" />
        </svg>
      );
    case "linea":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#121212" />
          <path d="M11 9.5V22.5H20.5" stroke="white" strokeWidth="2.5" strokeLinecap="square" />
          <circle cx="21" cy="11" r="2.2" fill="#61DFFF" />
        </svg>
      );
    case "solana":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sol-g" x1="6" y1="26" x2="26" y2="6" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9945FF" />
              <stop offset="1" stopColor="#14F195" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="16" fill="#111116" />
          <path d="M9.5 11.2H22.5L20.5 13.4H7.5L9.5 11.2Z" fill="url(#sol-g)" />
          <path d="M7.5 15.2H20.5L22.5 17.4H9.5L7.5 15.2Z" fill="url(#sol-g)" />
          <path d="M9.5 19.2H22.5L20.5 21.4H7.5L9.5 19.2Z" fill="url(#sol-g)" />
        </svg>
      );
    case "sui":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0B1B2E" />
          <path
            d="M16 7.5C16 7.5 22 14.5 22 18.8C22 22.1 19.3 24.8 16 24.8C12.7 24.8 10 22.1 10 18.8C10 14.5 16 7.5 16 7.5Z"
            stroke="#4DA2FF"
            strokeWidth="2.2"
          />
          <path d="M12.5 18.5C14.5 17 17.5 20.5 19.5 18.5" stroke="#4DA2FF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "aptos":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#111111" />
          <path d="M8.5 12H23.5M10.5 16H21.5M8.5 20H23.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "ton":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0098EA" />
          <path d="M10.5 11.5H21.5L16 23L10.5 11.5Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 11.5V23" stroke="white" strokeWidth="1.8" />
        </svg>
      );
    case "cosmos":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#2E3148" />
          <ellipse cx="16" cy="16" rx="9" ry="3.8" stroke="white" strokeWidth="1.4" transform="rotate(35 16 16)" />
          <ellipse cx="16" cy="16" rx="9" ry="3.8" stroke="white" strokeWidth="1.4" transform="rotate(-35 16 16)" />
          <circle cx="16" cy="16" r="2.2" fill="white" />
        </svg>
      );
    case "polkadot":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#FCE5F0" />
          <circle cx="16" cy="8.5" r="2.2" fill="#E6007A" />
          <circle cx="16" cy="23.5" r="2.2" fill="#E6007A" />
          <circle cx="9.5" cy="12.2" r="2.2" fill="#E6007A" />
          <circle cx="22.5" cy="12.2" r="2.2" fill="#E6007A" />
          <circle cx="9.5" cy="19.8" r="2.2" fill="#E6007A" />
          <circle cx="22.5" cy="19.8" r="2.2" fill="#E6007A" />
        </svg>
      );
    case "near":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#111111" />
          <path d="M10.5 21V11L21.5 21V11" stroke="#00EC97" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "bitcoin":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <text x="16" y="21" textAnchor="middle" fill="white" fontSize="14" fontWeight="800">
            ₿
          </text>
        </svg>
      );
    case "xrpl":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#23292F" />
          <path d="M10 10.5L16 15.2L22 10.5M10 21.5L16 16.8L22 21.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "tron":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#FF0013" />
          <path d="M9.5 10.5L22.5 13L15.2 23L9.5 10.5Z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case "cardano":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0033AD" />
          <circle cx="16" cy="16" r="2.4" fill="white" />
          <circle cx="16" cy="9.5" r="1.4" fill="white" />
          <circle cx="16" cy="22.5" r="1.4" fill="white" />
          <circle cx="10.2" cy="12.7" r="1.4" fill="white" />
          <circle cx="21.8" cy="12.7" r="1.4" fill="white" />
          <circle cx="10.2" cy="19.3" r="1.4" fill="white" />
          <circle cx="21.8" cy="19.3" r="1.4" fill="white" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#111111" />
          <circle cx="16" cy="16" r="5" stroke="white" strokeWidth="2" />
        </svg>
      );
  }
}
