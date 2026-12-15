# SEPARA — Permission-Separated AI Agent Wallet Infrastructure

**"Your agent can think. It cannot take control."**

SEPARA is a full-stack AI agent wallet security platform built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, wagmi/viem, and Prisma ORM. Autonomous agents submit structured payment proposals via scoped `PROPOSE_ONLY` credentials while private keys, spending policies, and independent human authorization channels remain completely isolated.

## Security Architecture

- **Agent Runtime (`PROPOSE_ONLY`)**: Can submit proposals to `/api/agent/proposals` and poll sanitized status. Cannot access private keys, policy endpoints, approval endpoints, or emergency unlock controls (`403 AGENT_CHANNEL_ISOLATED`).
- **Policy Engine**: Server-side fail-closed evaluation enforcing per-tx caps, daily/weekly limits, recipient allowlists/blocklists, approved contracts, token allowlists, operating hours, and emergency locks. Policy updates require fresh owner authentication and create versioned history diffs.
- **Human Approval Center**: Cryptographically binds owner approvals via HMAC-SHA256 over `{ requestId, amount, token, recipient, chainId, calldataHash, nonce, policyVersion, expiresAt }`. Supports owner password, WebAuthn Passkey enrollment, and clearly labeled passkey simulation.
- **Isolated Secure Signer**: Re-verifies policy version, expiration, emergency lock, and cryptographic approval binding immediately prior to simulated ERC-4337 Base execution.

## Local Development

```bash
pnpm install
npx prisma db push
npx prisma generate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Demo Owner Sandbox**: Click **Launch Dashboard** or **Enter Demo Owner Sandbox** on `/login` (Demo owner password: `SeparaDemo2026!`).
- **PostgreSQL Production**: Update `provider = "postgresql"` in `prisma/schema.prisma` and set `DATABASE_URL` in `.env`.
