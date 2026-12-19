<div align="center">

# SEPARA — Permission-Separated AI Agent Wallet

### *"Your agent can think. It cannot take control."*

**Permission-separated financial security infrastructure for autonomous AI agents.**  
Let AI agents propose payments across APIs, compute, and vendors while keeping private keys, spending policies, and independent human authorization in strictly isolated security boundaries.

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-080808?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19.3-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Supabase](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Firebase](https://img.shields.io/badge/Auth-Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Base](https://img.shields.io/badge/Primary_Network-Base_ERC--4337-0052FF?style=flat-square)](https://base.org/)

</div>

---

## Table of Contents

1. [Visual Showcase](#-visual-showcase)
2. [Why SEPARA & What New Users Use It For](#-why-separa--what-new-users-use-it-for)
3. [Architecture & Security Node Representation](#-architecture--security-node-representation)
4. [End-to-End Payment & Approval Flow (With Examples)](#-end-to-end-payment--approval-flow-with-examples)
5. [How New Users Get Started](#-how-new-users-get-started)
6. [Cross-Platform & Mobile Support (iOS, Android, Tablet, Desktop)](#-cross-platform--mobile-support-ios-android-tablet-desktop)
7. [Multichain Ecosystem Status](#-multichain-ecosystem-status)
8. [Tech Stack](#-tech-stack)
9. [Database Schema (11 Relational Tables)](#-database-schema-11-relational-tables)
10. [Project Structure](#-project-structure)
11. [Local Development & Deployment](#-local-development--deployment)

---

## 📸 Visual Showcase

### 1. Landing Page & Three-Layer Security Architecture
SEPARA's hero section introduces the three isolated layers — **01 Owner Authorization** (Yellow), **02 Policy & Approval Gate** (Violet), and **03 Agent Proposal Runtime** (White, `Propose Only` / `No Key Access` / `Policy Edits: Blocked`).

![SEPARA Landing Page Hero](./docs/images/landing-hero.jpg)

---

### 2. Institutional Owner Dashboard (`/dashboard`)
Real-time control plane featuring animated financial counters (`$12,450.00` Treasury Balance, `04` Active Agents, `03` Pending Approvals, `128` Protected Transactions), `Owner | Developer` mode switch, network selector, and daily spending allowance gauges.

![SEPARA Dashboard Overview](./docs/images/dashboard-overview.jpg)

---

### 3. Human Approval Center (`/dashboard/approvals`)
Payments exceeding autonomous micro-spend limits are paused in the isolated Human Approval Center. Every approval is cryptographically bound (`HMAC-SHA256`) to the exact request hash before execution.

![SEPARA Pending Approvals](./docs/images/pending-approvals.jpg)

---

### 4. Transaction Feed & Cryptographic Audit Inspection (`/dashboard/transactions`)
Every proposal, auto-approved micro-payment, human-approved settlement, and policy-rejected request is tracked with recipient, token, USD equivalent, status badge, and clickable inspection drawer.

![SEPARA Recent Transactions](./docs/images/recent-transactions.png)

---

### 5. Multi-Wallet Connection Modal
Dark-surface Web3 connector supporting **WalletConnect (QR Code)**, **MetaMask**, **Bitget Wallet**, **SubWallet**, **Trust Wallet**, and **Coinbase Wallet**, with live injected provider detection and search across 550+ wallets.

![SEPARA Connect Wallet Modal](./docs/images/connect-wallet-modal.png)

---

## 🎯 Why SEPARA & What New Users Use It For

Autonomous AI agents increasingly need to pay for API credits, GPU compute, RPC nodes, and vendor invoices—but giving an LLM or agent runtime direct access to a private key or unrestricted smart wallet is catastrophic if prompt injection, hallucination, or credential leakage occurs.

**SEPARA solves this by separating intelligence from authority:**
- **AI engineers & agent builders** issue scoped `PROPOSE_ONLY` API keys (`spk_live_...`) to OpenAI Agents SDK, LangGraph, Claude Tool Use, or custom MCP agents so agents can request payments without ever holding signing keys.
- **Web3 treasury & operations teams** enforce strict server-side limits (per-transaction caps, daily/weekly caps, recipient allowlists/blocklists, contract restrictions, operating hours, and one-click Emergency Locks).
- **Human owners & reviewers** authorize high-value payouts independently from desktop or mobile using owner passwords, Google/Firebase re-authentication, or hardware WebAuthn passkeys (Touch ID / Face ID / Windows Hello).

### Common Real-World Workflows
| Use Case | Autonomous Rule Example | Human Gate Trigger |
| :--- | :--- | :--- |
| **Metered LLM & Inference Billing** | Auto-approve `< $25` USDC to allowlisted OpenRouter treasury | Any payout `>= $25` or unlisted recipient requires human approval |
| **Blockchain RPC & Infra Top-Ups** | Auto-approve `< $15` USDC to Alchemy / Cloudflare endpoints | Spikes above daily `$600` cap are automatically blocked |
| **GPU Compute Cluster Escrow** | Strict `$400` single-tx cap + allowlisted compute provider only | Unlisted bridge transfers or excess amounts are rejected (`REJECTED`) |
| **Paymaster Gas Sponsorship** | ETH paymaster top-ups within operating hours (`06:00–22:00`) | All ETH refills above threshold route to Human Approval Center |

---

## 🏗 Architecture & Security Node Representation

SEPARA enforces **fail-closed permission separation** across four isolated boundary nodes. An agent credential (`spk_live_...`) can **only** reach `/api/agent/proposals` and **never** reaches policy edits, human approval endpoints, or signing keys.

### Interactive Flow Diagram

```mermaid
flowchart LR
    subgraph B1["Boundary 1: Untrusted / Agent Runtime"]
        A["AI Agent Runtime\n(OpenAI / LangGraph / MCP)\nCredential: PROPOSE_ONLY (spk_live_...)"]
    end

    subgraph B2["Boundary 2: SEPARA Validation & Policy Engine"]
        API["Proposal API\nPOST /api/agent/proposals\n(Zod + Nonce Uniqueness)"]
        PE["Deterministic Policy Engine\n(Max Tx, Daily/Weekly Caps,\nAllowlist, Hours, Emergency Lock)"]
    end

    subgraph B3["Boundary 3: Isolated Human Owner Channel"]
        HA["Human Approval Center\n(Owner Password / Firebase Google /\nWebAuthn Passkey + HMAC-SHA256)"]
    end

    subgraph B4["Boundary 4: Signing & Immutable Audit"]
        SG["Isolated Secure Signer\n(Re-checks Policy + Binding +\nExpiry Pre-Sign)"]
        BC["Base Network\n(ERC-4337 Smart Account\nSimulation / Execution)"]
        AUD["Immutable Hash-Chained\nAudit & Security Logs"]
    end

    A -->|"1. Structured Proposal JSON"| API
    API -->|"2. Evaluate Rules"| PE
    PE -->|"Auto-Approve (< threshold)"| SG
    PE -->|"Exceeds Autonomous Cap"| HA
    PE -.->|"Policy Violation"| AUD
    HA -->|"3. Signed HMAC Payload Binding"| SG
    SG -->|"4. Execute Authorized Tx"| BC
    SG --> AUD
    A -. "ACCESS DENIED — 403 AGENT_CHANNEL_ISOLATED" .-> HA
    A -. "ACCESS DENIED — 403 AGENT_CHANNEL_ISOLATED" .-> PE

    style B1 fill:#FFFFFF,stroke:#E8E8EB,color:#111111
    style B2 fill:#6254F4,stroke:#5243E8,color:#FFFFFF
    style B3 fill:#FFC52F,stroke:#E0A800,color:#141318
    style B4 fill:#141318,stroke:#302F38,color:#FFFFFF
```

### Node Isolation Matrix

```text
+-----------------------------------------------------------------------------+
| NODE 1: AI AGENT RUNTIME (Propose-Only)                                     |
|  - Holds: spk_live_... (SHA-256 hashed on server, scope = PROPOSE_ONLY)     |
|  - Allowed: POST /api/agent/proposals, GET /api/agent/proposals/[requestId] |
|  - Blocked: /api/policies, /api/approvals, /api/security, /api/keys  [403]  |
+--------------------------------------+--------------------------------------+
                                       | Structured Proposal + Nonce
                                       v
+-----------------------------------------------------------------------------+
| NODE 2: SERVER POLICY ENGINE (Fail-Closed Evaluator)                        |
|  - Checks: Global & Wallet Emergency Lock -> Agent/Wallet Status -> Token   |
|    Allowlist -> Blocked Recipients -> Approved Allowlist -> Operating Hours -> |
|    Max Tx Cap -> Daily Allowance -> Weekly Allowance -> Auto-Approve Cap    |
|  - Outputs: AUTO_APPROVED | HUMAN_APPROVAL_REQUIRED | REJECTED              |
+-----------------------+-----------------------------------+-----------------+
                        | Auto (< cap)                      | Exceeds cap
                        |                                   v
                        |   +-------------------------------------------------+
                        |   | NODE 3: HUMAN APPROVAL CHANNEL (Owner-Only)     |
                        |   |  - Auth: Firebase / Password / WebAuthn Passkey |
                        |   |  - Binds HMAC-SHA256 over canonical payloadHash |
                        |   +-----------------------+-------------------------+
                        v                           v
+-----------------------------------------------------------------------------+
| NODE 4: ISOLATED SECURE SIGNER & AUDIT LOG                                  |
|  - Re-verifies policy version, expiry, lock state, and HMAC binding         |
|  - Executes ERC-4337 transaction (simulated Base execution in MVP)          |
|  - Appends hash-chained AuditEvent & SecurityEvent logs                     |
+-----------------------------------------------------------------------------+
```

---

## 🔄 End-to-End Payment & Approval Flow (With Examples)

### Step 1 — Agent Submits a Payment Proposal (`PROPOSE_ONLY`)
Agents only hold a `PROPOSE_ONLY` API key generated in **Dashboard → Developer Tools (`/dashboard/developers`)**.

```bash
curl -X POST http://localhost:3000/api/agent/proposals \
  -H "Authorization: Bearer spk_live_YOUR_AGENT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": "240.00",
    "token": "USDC",
    "recipient": "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
    "purpose": "Scale H100 inference cluster capacity",
    "humanIntent": "Authorize Q4 inference scaling budget up to $300/batch",
    "nonce": 10042,
    "expiresInMinutes": 60
  }'
```

#### Agent Tool Call Example (TypeScript / MCP)
```ts
const response = await fetch("https://your-separa-domain.vercel.app/api/agent/proposals", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.SEPARA_AGENT_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    amount: "18.50",
    token: "USDC",
    recipient: "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
    purpose: "OpenRouter inference cluster batch settlement",
    nonce: 10043,
  }),
});

const result = await response.json();
// Agent receives ONLY sanitized status — never private keys, approval tokens, or policy configs:
// { requestId: "req_...", status: "EXECUTED" | "PENDING_APPROVAL" | "REJECTED", policyDecision, reason, txHash }
```

### Step 2 — Possible Server Policy Decisions
| Scenario | HTTP | Server Decision | Result |
| :--- | :--- | :--- | :--- |
| `$18.50` USDC to allowlisted vendor (`< $25` auto-cap) | `200` | `AUTO_APPROVED` | Forwarded to Secure Signer & recorded as `EXECUTED` |
| `$240.00` USDC to allowlisted vendor (`> $25` auto-cap, `<= $750` max tx) | `200` | `HUMAN_APPROVAL_REQUIRED` | Queued in Approval Center (`PENDING_APPROVAL`), balance escrowed |
| `$980.00` USDC or unlisted / blocked address | `200` | `REJECTED` | Blocked fail-closed + `SecurityEvent` logged |
| Agent calls `/api/policies` or `/api/approvals` with `spk_live_...` | `403` | `AGENT_CHANNEL_ISOLATED` | Immediately blocked + `CRITICAL` `SecurityEvent` recorded |

### Step 3 — Cryptographic Payload Binding on Human Approval
When an owner clicks **Approve and authorize** in `/dashboard/approvals`, SEPARA binds the decision via `HMAC-SHA256` to the exact immutable transaction payload:

```json
{
  "requestId": "req_demo_301",
  "amount": "240.00",
  "token": "USDC",
  "recipient": "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
  "chainId": 8453,
  "calldataHash": "0x...",
  "nonce": 104,
  "policyVersion": 3,
  "expiresAtIso": "2026-12-19T20:00:00.000Z"
}
```
If the request expires, the policy version changes, Emergency Lock is activated, or the payload hash does not match, the signer **fails closed** and rejects execution.

---

## 🚀 How New Users Get Started

1. **Instant Demo View (Zero Setup Required)**
   - Visit `/` and click **Launch Dashboard**, or navigate straight to `/dashboard`.
   - SEPARA automatically opens the pre-seeded Demo Owner workspace (`demo@separa.security`, password: `SeparaDemo2026!`) containing **4 autonomous agents**, **4 scoped Base smart wallets** totaling `$12,450.00` demo balance, `$2,500.00` daily cap, and **3 pending human approvals** ready to test.
2. **Create Your Own Owner Account (`/register` & `/login`)**
   - Sign up or sign in with **Continue with Google** (Firebase OAuth) or **Email & Password** (Firebase Auth / Supabase Auth fallback).
   - Toggle **"Initialize with starter demo agent wallets..."** during signup to provision pre-configured agents immediately, or start with a clean empty vault.
3. **Connect Your Web3 Owner Wallet**
   - Click **Connect Wallet** in the header to link MetaMask, WalletConnect (QR), Coinbase Wallet, Bitget Wallet, Trust Wallet, or SubWallet. *(Note: Connecting a Web3 wallet links your owner identity—it never auto-approves agent proposals.)*
4. **Configure Policies & Enroll Biometrics**
   - Go to **Policy Engine (`/dashboard/policies`)** to customize max single-tx limits, daily/weekly caps, recipient allowlists, blocked addresses, operating hours, and auto-approval thresholds.
   - *(Optional)* Go to **Settings (`/dashboard/settings`)** to enroll a browser **WebAuthn Passkey** (Face ID / Touch ID / Windows Hello).
5. **Issue an Agent API Key & Run Proposals**
   - Go to **Developer Tools (`/dashboard/developers`)**, create a `PROPOSE_ONLY` API key, copy the one-time `spk_live_...` token, and submit proposals from your AI agent or from the built-in **Test Proposal Simulator** in `/dashboard/transactions`.

---

## 📱 Cross-Platform & Mobile Support (iOS, Android, Tablet, Desktop)

SEPARA adapts its layout and interaction model specifically for each device class instead of merely shrinking desktop tables:

| Platform / Device | Supported Browsers & Apps | Experience & Capabilities |
| :--- | :--- | :--- |
| **iOS (iPhone & iPad)** | Safari (iOS 16+), Chrome iOS, MetaMask Mobile / Trust Wallet / Coinbase Wallet in-app browsers | Dedicated dark mobile wallet UI (`#141318`) with stacked **Owner (Yellow)**, **Guardian (Violet)**, and **Policy (White)** cards; fixed 5-tab bottom bar respecting `env(safe-area-inset-bottom)` for iPhone Home Indicator / Dynamic Island; 3-screen mobile payment approval flow; **Face ID / Touch ID** via WebAuthn Passkeys; **WalletConnect QR / deep-link** connection. |
| **Android (Phones & Tablets)** | Chrome for Android, Brave, Samsung Internet, Bitget / MetaMask / Trust / SubWallet mobile browsers | Full mobile dark wallet canvas (`< 1024px`), touch-friendly `48–52px` pill buttons, zero horizontal overflow, **Android Biometric / Fingerprint** WebAuthn Passkey enrollment, and **WalletConnect QR / deep-link** wallet pairing. |
| **Tablet (`768px–1023px`)** | iPadOS Safari, Android Chrome, Edge | Adaptive 2-column metric and agent grids with mobile bottom wallet bar (`< lg`) switching smoothly to desktop rail at `lg`. |
| **Desktop (`>= 1024px`)** | Chrome, Brave, Edge, Firefox, Safari (macOS, Windows, Linux) | Clean light institutional fintech dashboard (`#F8F8F8` / `#FFFFFF`), sticky `280px` sidebar with `OWNER \| DEVELOPER` switch, animated counters, slide-over transaction inspection drawer, CSV audit export, and direct injected browser extension wallets. |

---

## 🌐 Multichain Ecosystem Status

SEPARA accurately distinguishes **live settlement**, **available EVM network switching**, and **roadmap adapters** on `/dashboard/multichain` (`src/lib/multichain.ts`):

| Ecosystem | Networks | Status | Execution / Adapter Notes |
| :--- | :--- | :--- | :--- |
| **Primary Settlement** | **Base** (`Chain ID: 8453`) | **Live** (Simulated Execution + Policy Engine) | Active ERC-4337 smart account simulation, USDC & ETH policies, cryptographic binding |
| **EVM Ecosystem** | **Ethereum** (`1`), **Arbitrum** (`42161`), **Optimism** (`10`), **Polygon** (`137`), **BNB Chain** (`56`), **Avalanche** (`43114`), **Linea** (`59144`) | **Available** | Live owner wallet connection & chain switching via `wagmi`; shares universal policy checks |
| **Non-EVM Ecosystem** | **Solana**, **Sui**, **Aptos**, **TON**, **Cosmos**, **Polkadot**, **NEAR** | **Coming Soon** | Chain-specific adapters (SPL/Squads, Move, Authz, Substrate Proxy) in roadmap |
| **Additional Ecosystems** | **Bitcoin**, **XRP Ledger**, **TRON**, **Cardano** | **Coming Soon** | PSBT co-signer, XRPL multi-sign, TVM, Plutus script guards planned |

> **Simulation Transparency:** Demo balances (`$12,450.00` at demo reference prices `USDC = $1.00`, `ETH = $3,250.00`) and Base ERC-4337 signer execution hashes (`ERC4337_SIMULATED_SIGNER`, `isSimulated: true`) are explicitly labeled in the UI and database so simulated sandbox transactions are never misrepresented as mainnet on-chain transfers.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Routing** | Next.js `16.5.1` (App Router, Webpack build), React `19.3.1`, TypeScript `5.x` |
| **Styling & Typography** | Tailwind CSS `4.3.3`, Inter Tight, Inter, Space Grotesk, JetBrains Mono, IBM Plex Mono (`@fontsource/*`) |
| **Motion & Visualization** | Framer Motion `15.0.2` (word-by-word reveals, staggered cards/rows, `prefers-reduced-motion`), Lucide React, Recharts `3.11.3` |
| **Authentication & Identity** | Firebase Client SDK `13.5.1` & Firebase Admin SDK `14.7.0` (Google OAuth + Email/Password + ID token verification), Supabase SSR `@supabase/ssr` (optional auth fallback), WebAuthn browser passkeys, HMAC-SHA256 HTTP-only `separa_session` cookies |
| **Database & Validation** | PostgreSQL (Supabase), Prisma ORM `6.19.3` (`@prisma/client`), Zod `4.6.7`, in-memory demo fallback (`demo-store.ts`) |
| **Web3 Connectivity** | `wagmi 3.7.12`, `viem 2.58.13`, `@tanstack/react-query`, WalletConnect + Injected EIP-1193 connectors |

---

## 🗄 Database Schema (11 Relational Tables)

Defined in [`prisma/schema.prisma`](./prisma/schema.prisma) and [`supabase/migrations/001_separa_schema.sql`](./supabase/migrations/001_separa_schema.sql) (with Row Level Security + additive [`002_firebase_auth.sql`](./supabase/migrations/002_firebase_auth.sql)):

| # | Table | Purpose |
| :-: | :--- | :--- |
| 1 | `User` | Human owner account (`id`, `email`, `supabaseUserId`, optional `firebaseUid`, WebAuthn ID, connected Web3 address, `globalEmergencyLock`) |
| 2 | `Agent` | Autonomous AI agent profile (`name`, `framework`, `status`: `ACTIVE` \| `PAUSED` \| `REVOKED`) |
| 3 | `AgentWallet` | Scoped ERC-4337 wallet (`address`, `network`, `chainId`, `usdcBalance`, `ethBalance`, `lockedUsdc`, `isDemo`) |
| 4 | `WalletPolicy` | Server-enforced policy bounds (`maxTransactionUsd`, `dailyLimitUsd`, `weeklyLimitUsd`, `autoApproveBelowUsd`, allowlists/blocklists, hours, `emergencyLock`) |
| 5 | `PolicyVersion` | Immutable version history (`previousConfigJson`, `newConfigJson`, `changeSummary`, `updatedByEmail`, `authMethod`) |
| 6 | `PaymentProposal` | Agent payment requests (`requestId`, `(walletId, nonce)` uniqueness, `calldataHash`, `payloadHash`, `policyDecision`, `policyChecksJson`, `expiresAt`) |
| 7 | `HumanApproval` | Cryptographically bound owner decisions (`decision`, `authMethod`, `signatureDigest`, `boundPayloadHash`) |
| 8 | `Transaction` | Signer execution records (`txHash`, `network`, `token`, `amount`, `status`, `signerType`, `isSimulated`, `blockNumber`) |
| 9 | `AuditEvent` | Hash-chained compliance trail (`eventType`, `actorType`, `humanIntent`, `agentRequestJson`, `integrityHash`) |
| 10 | `APIKey` | Scoped agent credentials (`keyPrefix`, SHA-256 `keyHash`, `scope = PROPOSE_ONLY`, `status`) |
| 11 | `SecurityEvent` | Isolation & policy violation alerts (`severity`, `category`, `blockedAction`, `actor`, `resolved`) |

---

## 📁 Project Structure

```text
c:\Agentwallet
├── prisma/
│   └── schema.prisma                  # PostgreSQL Prisma schema (11 models)
├── supabase/
│   └── migrations/
│       ├── 001_separa_schema.sql      # Full Supabase table creation, trigger & RLS migration
│       └── 002_firebase_auth.sql      # Non-destructive optional firebaseUid column migration
├── docs/
│   └── images/                        # README screenshots
├── src/
│   ├── app/
│   │   ├── page.tsx                   # Public landing page & interactive architecture
│   │   ├── login/page.tsx             # Google + Email/Password + Demo Sandbox sign-in
│   │   ├── register/page.tsx          # Owner provisioning & workspace seeding
│   │   ├── developers/page.tsx        # Public SDK, API & MCP documentation
│   │   ├── auth/callback/route.ts     # Supabase OAuth/email confirmation callback
│   │   ├── dashboard/                 # Overview, Wallets, Multichain, Transactions, Approvals, Policies, Security, Audit, Developers, Settings
│   │   └── api/
│   │       ├── auth/                  # firebase, login, register, logout, me
│   │       ├── agent/proposals/       # PROPOSE_ONLY agent submission & status polling
│   │       ├── approvals/             # Human approval list & HMAC decision binding
│   │       ├── policies/              # Owner-only policy retrieval & updates
│   │       ├── wallets/               # Agent wallet CRUD, pause, revoke
│   │       ├── transactions/          # Filterable transaction feed
│   │       ├── security/              # Security posture & global/wallet Emergency Lock
│   │       ├── audit/                 # Audit log queries & CSV export
│   │       ├── keys/                  # One-time agent API key creation & revocation
│   │       └── demo/reset/            # Reset sandbox baseline
│   ├── components/
│   │   ├── dashboard/                 # Stat cards, WalletOverview, TransactionDrawer, Demo reset
│   │   ├── landing/                   # Hero architecture diagram & interactive layers
│   │   ├── layout/                    # Sidebar, Header, MobileNavigation, WaveBackground
│   │   ├── motion/                    # WordReveal, AnimatedNumber, FadeIn, StaggerContainer
│   │   ├── multichain/                # EcosystemExplorer, NetworkSelectorDropdown, UniversalPolicyFlow
│   │   ├── ui/                        # ConnectWalletModal, OwnerAuthModal, Web3ConnectButton, ActionButton
│   │   └── wallet/                    # Mobile stacked cards, PaymentApproval 3-screen flow, ApprovalTimeline
│   └── lib/
│       ├── firebase/                  # client.ts, admin.ts, env.ts, sync.ts
│       ├── supabase/                  # client.ts, server.ts, sync.ts
│       ├── auth.ts                    # Session cookies, owner isolation guard, re-auth verification
│       ├── crypto.ts                  # HMAC-SHA256 bindings, scrypt, API key hashing, payload hashes
│       ├── policy-engine.ts           # Fail-closed server policy evaluator
│       ├── signer.ts                  # Isolated ERC-4337 simulated signer
│       ├── audit.ts                   # Hash-chained audit & security logger
│       ├── seed.ts                    # 4-agent $12,450 demo workspace seeder
│       ├── demo-store.ts              # Serverless fallback store when DB is unconfigured
│       └── multichain.ts              # Multichain network registry & integration statuses
├── next.config.ts                     # Transpiles firebase-admin, jwks-rsa, jose cleanly for Node
├── SUPABASE_SETUP.md                  # Detailed Supabase database & auth setup guide
└── .env.example                       # Environment variable template
```

---

## 💻 Local Development & Deployment

### Prerequisites
- **Node.js `>= 22`** (matches `firebase-admin@14.7.0` engine specification; `next.config.ts` also transpiles `firebase-admin`, `jwks-rsa`, and `jose` for compatibility on Vercel runtimes)
- **pnpm `9.x+`**
- A **Supabase PostgreSQL** project + **Firebase Auth** project (optional for local demo mode; required for live user persistence & Google Sign-In)

### 1. Install Dependencies & Generate Prisma Client
```bash
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):
```bash
cp .env.example .env
```
Required variables for production:
- **Firebase Client SDK (public):** `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
- **Firebase Admin SDK (server-only):** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` *(or `FIREBASE_SERVICE_ACCOUNT_KEY`)*
- **Database (server-only):** `DATABASE_URL` (Supabase PostgreSQL Pooler or Direct URI)
- **SEPARA Signing & Session Secrets (server-only):** `SEPARA_SESSION_SECRET`, `SEPARA_APPROVAL_HMAC_SECRET`, `SEPARA_SIGNER_MASTER_SEED`
- **Optional WalletConnect:** `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`

### 3. Initialize Supabase Database Tables
Run [`supabase/migrations/001_separa_schema.sql`](./supabase/migrations/001_separa_schema.sql) (and optionally [`002_firebase_auth.sql`](./supabase/migrations/002_firebase_auth.sql)) in **Supabase Dashboard → SQL Editor**, or push via Prisma:
```bash
npx prisma db push
npx prisma generate
```

### 4. Start Development or Production Build
```bash
# Development server
pnpm dev

# Type check, lint, and production build
pnpm exec tsc --noEmit
pnpm lint
pnpm build
pnpm start
```

Open [http://localhost:3000](http://localhost:3000) to view the landing page, or [http://localhost:3000/dashboard](http://localhost:3000/dashboard) to enter the Demo Owner Sandbox immediately.

### 5. Vercel Deployment Checklist
1. Push repository to GitHub and import into **Vercel**.
2. Set **Node.js Version** to **22.x** in **Vercel → Project Settings → General**.
3. Add all environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**.
4. In **Firebase Console → Authentication → Settings → Authorized domains**, add your `*.vercel.app` (and custom) domain so Google Sign-In popups succeed in production.

---

<div align="center">

**SEPARA — "AI can propose. You remain in control."**

</div>
