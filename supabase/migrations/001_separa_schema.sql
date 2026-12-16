-- =============================================================================
-- SEPARA — Permission-Separated Agent Wallet
-- Complete Supabase PostgreSQL Database Schema & Row Level Security Migration
-- Run this script in Supabase Dashboard -> SQL Editor -> New Query
-- Matches prisma/schema.prisma 1:1 (PostgreSQL provider)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. "User" — Human Owner Accounts (linked 1:1 with Supabase auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."User" (
  "id"                   TEXT NOT NULL,
  "supabaseUserId"       TEXT,
  "email"                TEXT NOT NULL,
  "name"                 TEXT NOT NULL,
  "passwordHash"         TEXT NOT NULL DEFAULT 'SUPABASE_MANAGED',
  "role"                 TEXT NOT NULL DEFAULT 'OWNER',
  "webauthnCredentialId" TEXT,
  "webauthnPublicKey"    TEXT,
  "connectedWeb3Address" TEXT,
  "globalEmergencyLock"  BOOLEAN NOT NULL DEFAULT false,
  "createdAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_supabaseUserId_key" ON public."User"("supabaseUserId");
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON public."User"("email");

-- -----------------------------------------------------------------------------
-- 2. "Agent" — Autonomous AI Agent Identities (Propose-Only Runtime)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Agent" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "name"        TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "framework"   TEXT NOT NULL DEFAULT 'Custom MCP',
  "status"      TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Agent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Agent_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Agent_userId_idx" ON public."Agent"("userId");

-- -----------------------------------------------------------------------------
-- 3. "AgentWallet" — Scoped ERC-4337 Smart Account Wallets on Base
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."AgentWallet" (
  "id"             TEXT NOT NULL,
  "userId"         TEXT NOT NULL,
  "agentId"        TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "description"    TEXT NOT NULL,
  "address"        TEXT NOT NULL,
  "network"        TEXT NOT NULL DEFAULT 'Base',
  "chainId"        INTEGER NOT NULL DEFAULT 8453,
  "status"         TEXT NOT NULL DEFAULT 'ACTIVE',
  "usdcBalance"    DOUBLE PRECISION NOT NULL DEFAULT 0,
  "ethBalance"     DOUBLE PRECISION NOT NULL DEFAULT 0,
  "lockedUsdc"     DOUBLE PRECISION NOT NULL DEFAULT 0,
  "isDemo"         BOOLEAN NOT NULL DEFAULT true,
  "lastActivityAt" TIMESTAMP(3),
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AgentWallet_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgentWallet_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AgentWallet_agentId_fkey"
    FOREIGN KEY ("agentId") REFERENCES public."Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "AgentWallet_address_key" ON public."AgentWallet"("address");
CREATE INDEX IF NOT EXISTS "AgentWallet_userId_idx" ON public."AgentWallet"("userId");
CREATE INDEX IF NOT EXISTS "AgentWallet_agentId_idx" ON public."AgentWallet"("agentId");

-- -----------------------------------------------------------------------------
-- 4. "WalletPolicy" — Server-Enforced Spending & Allowlist Policies
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."WalletPolicy" (
  "id"                      TEXT NOT NULL,
  "walletId"                TEXT NOT NULL,
  "version"                 INTEGER NOT NULL DEFAULT 1,
  "maxTransactionUsd"       DOUBLE PRECISION NOT NULL DEFAULT 100,
  "dailyLimitUsd"           DOUBLE PRECISION NOT NULL DEFAULT 500,
  "weeklyLimitUsd"          DOUBLE PRECISION NOT NULL DEFAULT 2500,
  "autoApproveBelowUsd"     DOUBLE PRECISION NOT NULL DEFAULT 10,
  "humanApprovalAboveUsd"   DOUBLE PRECISION NOT NULL DEFAULT 10,
  "allowedTokensJson"       TEXT NOT NULL DEFAULT '["USDC","ETH"]',
  "approvedRecipientsJson"  TEXT NOT NULL DEFAULT '[]',
  "blockedRecipientsJson"   TEXT NOT NULL DEFAULT '[]',
  "approvedContractsJson"   TEXT NOT NULL DEFAULT '[]',
  "blockUnlistedRecipients" BOOLEAN NOT NULL DEFAULT true,
  "operatingHoursEnabled"   BOOLEAN NOT NULL DEFAULT false,
  "allowedHoursStart"       INTEGER NOT NULL DEFAULT 0,
  "allowedHoursEnd"         INTEGER NOT NULL DEFAULT 23,
  "emergencyLock"           BOOLEAN NOT NULL DEFAULT false,
  "updatedByUserId"         TEXT,
  "updatedAt"               TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "WalletPolicy_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WalletPolicy_walletId_fkey"
    FOREIGN KEY ("walletId") REFERENCES public."AgentWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "WalletPolicy_walletId_key" ON public."WalletPolicy"("walletId");

-- -----------------------------------------------------------------------------
-- 5. "PolicyVersion" — Immutable Policy Change History
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."PolicyVersion" (
  "id"                 TEXT NOT NULL,
  "policyId"           TEXT NOT NULL,
  "version"            INTEGER NOT NULL,
  "previousConfigJson" TEXT NOT NULL,
  "newConfigJson"      TEXT NOT NULL,
  "changeSummary"      TEXT NOT NULL,
  "updatedByEmail"     TEXT NOT NULL,
  "authMethod"         TEXT NOT NULL DEFAULT 'OWNER_PASSWORD',
  "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PolicyVersion_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PolicyVersion_policyId_fkey"
    FOREIGN KEY ("policyId") REFERENCES public."WalletPolicy"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PolicyVersion_policyId_idx" ON public."PolicyVersion"("policyId");

-- -----------------------------------------------------------------------------
-- 6. "PaymentProposal" — Structured Agent Payment Requests + Policy Decisions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."PaymentProposal" (
  "id"               TEXT NOT NULL,
  "walletId"         TEXT NOT NULL,
  "agentId"          TEXT NOT NULL,
  "userId"           TEXT NOT NULL,
  "requestId"        TEXT NOT NULL,
  "nonce"            INTEGER NOT NULL,
  "amount"           TEXT NOT NULL,
  "amountUsd"        DOUBLE PRECISION NOT NULL,
  "token"            TEXT NOT NULL,
  "recipient"        TEXT NOT NULL,
  "contractAddress"  TEXT,
  "calldataHash"     TEXT NOT NULL,
  "purpose"          TEXT NOT NULL,
  "humanIntent"      TEXT,
  "network"          TEXT NOT NULL DEFAULT 'Base',
  "chainId"          INTEGER NOT NULL DEFAULT 8453,
  "policyVersion"    INTEGER NOT NULL,
  "policyDecision"   TEXT NOT NULL,
  "policyChecksJson" TEXT NOT NULL,
  "reason"           TEXT NOT NULL,
  "status"           TEXT NOT NULL,
  "payloadHash"      TEXT NOT NULL,
  "expiresAt"        TIMESTAMP(3) NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PaymentProposal_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentProposal_walletId_fkey"
    FOREIGN KEY ("walletId") REFERENCES public."AgentWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentProposal_agentId_fkey"
    FOREIGN KEY ("agentId") REFERENCES public."Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentProposal_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "PaymentProposal_requestId_key" ON public."PaymentProposal"("requestId");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentProposal_walletId_nonce_key" ON public."PaymentProposal"("walletId", "nonce");
CREATE INDEX IF NOT EXISTS "PaymentProposal_userId_status_idx" ON public."PaymentProposal"("userId", "status");
CREATE INDEX IF NOT EXISTS "PaymentProposal_walletId_idx" ON public."PaymentProposal"("walletId");

-- -----------------------------------------------------------------------------
-- 7. "HumanApproval" — Cryptographically Bound Owner Authorizations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."HumanApproval" (
  "id"               TEXT NOT NULL,
  "proposalId"       TEXT NOT NULL,
  "userId"           TEXT NOT NULL,
  "decision"         TEXT NOT NULL,
  "authMethod"       TEXT NOT NULL,
  "signatureDigest"  TEXT NOT NULL,
  "boundPayloadHash" TEXT NOT NULL,
  "reason"           TEXT,
  "approvedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HumanApproval_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HumanApproval_proposalId_fkey"
    FOREIGN KEY ("proposalId") REFERENCES public."PaymentProposal"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "HumanApproval_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "HumanApproval_proposalId_key" ON public."HumanApproval"("proposalId");

-- -----------------------------------------------------------------------------
-- 8. "Transaction" — Signer & Blockchain Execution Records
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Transaction" (
  "id"          TEXT NOT NULL,
  "proposalId"  TEXT NOT NULL,
  "walletId"    TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "txHash"      TEXT NOT NULL,
  "network"     TEXT NOT NULL DEFAULT 'Base',
  "chainId"     INTEGER NOT NULL DEFAULT 8453,
  "token"       TEXT NOT NULL,
  "amount"      TEXT NOT NULL,
  "amountUsd"   DOUBLE PRECISION NOT NULL,
  "recipient"   TEXT NOT NULL,
  "status"      TEXT NOT NULL,
  "signerType"  TEXT NOT NULL DEFAULT 'ERC4337_SIMULATED_SIGNER',
  "isSimulated" BOOLEAN NOT NULL DEFAULT true,
  "blockNumber" INTEGER,
  "gasUsed"     TEXT,
  "executedAt"  TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Transaction_proposalId_fkey"
    FOREIGN KEY ("proposalId") REFERENCES public."PaymentProposal"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Transaction_walletId_fkey"
    FOREIGN KEY ("walletId") REFERENCES public."AgentWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Transaction_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Transaction_proposalId_key" ON public."Transaction"("proposalId");
CREATE UNIQUE INDEX IF NOT EXISTS "Transaction_txHash_key" ON public."Transaction"("txHash");
CREATE INDEX IF NOT EXISTS "Transaction_userId_createdAt_idx" ON public."Transaction"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "Transaction_walletId_idx" ON public."Transaction"("walletId");

-- -----------------------------------------------------------------------------
-- 9. "AuditEvent" — Immutable Hash-Chained Audit Trail
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."AuditEvent" (
  "id"               TEXT NOT NULL,
  "userId"           TEXT NOT NULL,
  "walletId"         TEXT,
  "proposalId"       TEXT,
  "requestId"        TEXT,
  "eventType"        TEXT NOT NULL,
  "actorType"        TEXT NOT NULL,
  "actorId"          TEXT NOT NULL,
  "humanIntent"      TEXT,
  "agentRequestJson" TEXT,
  "policyVersion"    INTEGER,
  "policyDecision"   TEXT,
  "humanDecision"    TEXT,
  "signerResult"     TEXT,
  "txHash"           TEXT,
  "summary"          TEXT NOT NULL,
  "metadataJson"     TEXT,
  "integrityHash"    TEXT NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditEvent_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AuditEvent_walletId_fkey"
    FOREIGN KEY ("walletId") REFERENCES public."AgentWallet"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AuditEvent_proposalId_fkey"
    FOREIGN KEY ("proposalId") REFERENCES public."PaymentProposal"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "AuditEvent_userId_createdAt_idx" ON public."AuditEvent"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "AuditEvent_eventType_idx" ON public."AuditEvent"("eventType");
CREATE INDEX IF NOT EXISTS "AuditEvent_proposalId_idx" ON public."AuditEvent"("proposalId");

-- -----------------------------------------------------------------------------
-- 10. "APIKey" — Scoped PROPOSE_ONLY Agent Credentials (SHA-256 Hash Only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."APIKey" (
  "id"         TEXT NOT NULL,
  "userId"     TEXT NOT NULL,
  "agentId"    TEXT NOT NULL,
  "name"       TEXT NOT NULL,
  "keyPrefix"  TEXT NOT NULL,
  "keyHash"    TEXT NOT NULL,
  "scope"      TEXT NOT NULL DEFAULT 'PROPOSE_ONLY',
  "status"     TEXT NOT NULL DEFAULT 'ACTIVE',
  "lastUsedAt" TIMESTAMP(3),
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revokedAt"  TIMESTAMP(3),

  CONSTRAINT "APIKey_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "APIKey_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "APIKey_agentId_fkey"
    FOREIGN KEY ("agentId") REFERENCES public."Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "APIKey_keyHash_key" ON public."APIKey"("keyHash");
CREATE INDEX IF NOT EXISTS "APIKey_userId_idx" ON public."APIKey"("userId");

-- -----------------------------------------------------------------------------
-- 11. "SecurityEvent" — Isolation Boundary & Policy Violation Alerts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."SecurityEvent" (
  "id"            TEXT NOT NULL,
  "userId"        TEXT NOT NULL,
  "walletId"      TEXT,
  "severity"      TEXT NOT NULL,
  "category"      TEXT NOT NULL,
  "title"         TEXT NOT NULL,
  "description"   TEXT NOT NULL,
  "blockedAction" TEXT,
  "actor"         TEXT NOT NULL,
  "resolved"      BOOLEAN NOT NULL DEFAULT false,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SecurityEvent_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SecurityEvent_walletId_fkey"
    FOREIGN KEY ("walletId") REFERENCES public."AgentWallet"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "SecurityEvent_userId_createdAt_idx" ON public."SecurityEvent"("userId", "createdAt");

-- -----------------------------------------------------------------------------
-- Automatic Auth Sync Trigger: Supabase auth.users -> public."User"
-- Keeps public."User" synchronized whenever a user signs up via Supabase Auth
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_separa_auth_user_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  display_name TEXT;
BEGIN
  display_name := COALESCE(
    NEW.raw_user_meta_data ->> 'name',
    SPLIT_PART(COALESCE(NEW.email, 'owner@separa.security'), '@', 1)
  );

  INSERT INTO public."User" (
    "id",
    "supabaseUserId",
    "email",
    "name",
    "passwordHash",
    "role",
    "updatedAt"
  )
  VALUES (
    NEW.id::text,
    NEW.id::text,
    LOWER(TRIM(NEW.email)),
    display_name,
    'SUPABASE_MANAGED',
    'OWNER',
    CURRENT_TIMESTAMP
  )
  ON CONFLICT ("email") DO UPDATE SET
    "supabaseUserId" = COALESCE(public."User"."supabaseUserId", EXCLUDED."supabaseUserId"),
    "updatedAt" = CURRENT_TIMESTAMP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_separa_auth_user_created ON auth.users;
CREATE TRIGGER on_separa_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_separa_auth_user_created();

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- Locks down PostgREST direct access while allowing owner-scoped reads.
-- Privileged writes (policies, approvals, API keys, signers) stay server-only
-- through Prisma / Next.js API routes.
-- -----------------------------------------------------------------------------
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Agent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AgentWallet" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WalletPolicy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PolicyVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PaymentProposal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HumanApproval" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Transaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AuditEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."APIKey" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SecurityEvent" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner reads own profile" ON public."User";
CREATE POLICY "Owner reads own profile"
  ON public."User" FOR SELECT
  TO authenticated
  USING (auth.uid()::text = "supabaseUserId" OR auth.uid()::text = "id");

DROP POLICY IF EXISTS "Owner updates own profile" ON public."User";
CREATE POLICY "Owner updates own profile"
  ON public."User" FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = "supabaseUserId" OR auth.uid()::text = "id")
  WITH CHECK (auth.uid()::text = "supabaseUserId" OR auth.uid()::text = "id");

DROP POLICY IF EXISTS "Owner reads own agents" ON public."Agent";
CREATE POLICY "Owner reads own agents"
  ON public."Agent" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "Agent"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own wallets" ON public."AgentWallet";
CREATE POLICY "Owner reads own wallets"
  ON public."AgentWallet" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "AgentWallet"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own wallet policies" ON public."WalletPolicy";
CREATE POLICY "Owner reads own wallet policies"
  ON public."WalletPolicy" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."AgentWallet" w
    JOIN public."User" u ON u."id" = w."userId"
    WHERE w."id" = "WalletPolicy"."walletId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own proposals" ON public."PaymentProposal";
CREATE POLICY "Owner reads own proposals"
  ON public."PaymentProposal" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "PaymentProposal"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own transactions" ON public."Transaction";
CREATE POLICY "Owner reads own transactions"
  ON public."Transaction" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "Transaction"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own audit events" ON public."AuditEvent";
CREATE POLICY "Owner reads own audit events"
  ON public."AuditEvent" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "AuditEvent"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));

DROP POLICY IF EXISTS "Owner reads own security events" ON public."SecurityEvent";
CREATE POLICY "Owner reads own security events"
  ON public."SecurityEvent" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "SecurityEvent"."userId" AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));
