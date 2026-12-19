import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["@prisma/client"],
  transpilePackages: ["firebase-admin", "jwks-rsa", "jose"],
};

export default nextConfig;
