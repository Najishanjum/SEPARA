"use client";

import React from "react";

export function WalletConnectLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#3B99FC" />
      <path
        d="M12.6 15.8C16.7 11.8 23.3 11.8 27.4 15.8L27.9 16.3C28.1 16.5 28.1 16.8 27.9 17L26.2 18.7C26.1 18.8 25.9 18.8 25.8 18.7L25.1 18C22.3 15.2 17.7 15.2 14.9 18L14.1 18.8C14 18.9 13.8 18.9 13.7 18.8L12 17.1C11.8 16.9 11.8 16.6 12 16.4L12.6 15.8ZM30.8 19.2L32.3 20.7C32.5 20.9 32.5 21.2 32.3 21.4L25.5 28.1C25.3 28.3 25 28.3 24.8 28.1L20 23.4C19.95 23.35 19.85 23.35 19.8 23.4L15 28.1C14.8 28.3 14.5 28.3 14.3 28.1L7.7 21.4C7.5 21.2 7.5 20.9 7.7 20.7L9.2 19.2C9.4 19 9.7 19 9.9 19.2L14.7 23.9C14.75 23.95 14.85 23.95 14.9 23.9L19.7 19.2C19.9 19 20.2 19 20.4 19.2L25.2 23.9C25.25 23.95 25.35 23.95 25.4 23.9L30.2 19.2C30.4 19 30.6 19 30.8 19.2Z"
        fill="white"
      />
    </svg>
  );
}

export function MetaMaskLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#2B231D" />
      <path d="M31.5 8.5L22.2 15.4L23.9 11.3L31.5 8.5Z" fill="#E17726" />
      <path d="M8.5 8.5L17.7 15.5L16.1 11.3L8.5 8.5Z" fill="#E27625" />
      <path d="M28.1 25.1L25.6 28.9L30.9 30.4L32.4 25.2L28.1 25.1Z" fill="#E27625" />
      <path d="M7.6 25.2L9.1 30.4L14.4 28.9L11.9 25.1L7.6 25.2Z" fill="#E27625" />
      <path d="M14.1 18.2L12.6 20.5L17.9 20.7L17.7 15L14.1 18.2Z" fill="#E27625" />
      <path d="M25.9 18.2L22.2 14.9L22.1 20.7L27.4 20.5L25.9 18.2Z" fill="#E27625" />
      <path d="M14.4 28.9L17.6 27.3L14.8 25.2L14.4 28.9Z" fill="#E27625" />
      <path d="M22.4 27.3L25.6 28.9L25.2 25.2L22.4 27.3Z" fill="#E27625" />
      <path d="M25.6 28.9L22.4 27.3L22.7 29.5L22.6 30.4L25.6 28.9Z" fill="#D5BFB2" />
      <path d="M14.4 28.9L17.4 30.4L17.3 29.5L17.6 27.3L14.4 28.9Z" fill="#D5BFB2" />
      <path d="M17.5 23.7L14.8 22.9L16.7 22L17.5 23.7Z" fill="#233447" />
      <path d="M22.5 23.7L23.3 22L25.2 22.9L22.5 23.7Z" fill="#233447" />
      <path d="M14.4 28.9L14.9 25.1L11.9 25.2L14.4 28.9Z" fill="#CC6228" />
      <path d="M25.1 25.1L25.6 28.9L28.1 25.2L25.1 25.1Z" fill="#CC6228" />
      <path d="M27.4 20.5L22.1 20.7L22.5 23.7L23.3 22L25.2 22.9L27.4 20.5Z" fill="#F5841F" />
      <path d="M14.8 22.9L16.7 22L17.5 23.7L17.9 20.7L12.6 20.5L14.8 22.9Z" fill="#F5841F" />
      <path d="M17.5 23.7L17.6 27.3L19.9 27.4L22.4 27.3L22.5 23.7L20 25L17.5 23.7Z" fill="#C0AC9D" />
    </svg>
  );
}

export function BitgetLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0B1921" />
      <path
        d="M13 10.5H20.2L28.5 18.8C29.2 19.5 29.2 20.5 28.5 21.2L20.2 29.5H13L21.8 20.7C22.2 20.3 22.2 19.7 21.8 19.3L13 10.5Z"
        fill="#00F0FF"
      />
    </svg>
  );
}

export function SubWalletLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="subw-grad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#004BFF" />
          <stop offset="1" stopColor="#2EE59D" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#subw-grad)" />
      <path
        d="M27.5 14.8L16.6 10.2V17.4L23.5 20.3L16.6 23.2V29.8L27.5 25.1V14.8ZM12.5 19.8L16.6 21.6V18L12.5 19.8Z"
        fill="white"
      />
    </svg>
  );
}

export function TrustWalletLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#FFFFFF" />
      <path
        d="M20 7.5C23.8 10.7 28.4 11.4 29.5 11.5C29.5 23.7 26.7 28.9 20 32.5C13.3 28.9 10.5 23.7 10.5 11.5C11.6 11.4 16.2 10.7 20 7.5Z"
        fill="#0500FF"
      />
      <path
        d="M20 10.5C22.9 12.8 26.2 13.4 27 13.5C27 22.8 24.9 26.8 20 29.7V10.5Z"
        fill="#47F2A7"
        fillOpacity="0.9"
      />
    </svg>
  );
}

export function CoinbaseWalletLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0052FF" />
      <circle cx="20" cy="20" r="11.5" fill="white" />
      <rect x="15.8" y="15.8" width="8.4" height="8.4" rx="2" fill="#0052FF" />
    </svg>
  );
}
