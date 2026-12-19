import crypto from "crypto";
import {
  computeAuditIntegrityHash,
  computeCalldataHash,
  computeDeterministicTxHash,
  computeProposalPayloadHash,
  DEMO_TOKEN_PRICES_USD,
  generateApiKey,
  generateDeterministicSmartAddress,
  hashPassword,
  signApprovalBinding,
  verifyPassword,
} from "@/lib/crypto";

export interface FallbackUser {
  id: string;
  email: string;
  name: string;
  role: string;
  passwordHash: string;
  webauthnCredentialId: string | null;
  connectedWeb3Address: string | null;
  globalEmergencyLock: boolean;
  referralCode?: string;
  referredBy?: string | null;
  referralCount?: number;
  createdAt: string;
}

export interface FallbackReferral {
  id: string;
  referrerUserId: string;
  referredUserId: string;
  referredEmail: string;
  referralCode: string;
  createdAt: string;
}

export interface FallbackAgent {
  id: string;
  userId: string;
  name: string;
  description: string;
  framework: string;
  status: string;
}

export interface FallbackPolicyVersion {
  id: string;
  policyId: string;
  version: number;
  previousConfigJson: string;
  newConfigJson: string;
  changeSummary: string;
  updatedByEmail: string;
  authMethod: string;
  createdAt: string;
}

export interface FallbackPolicy {
  id: string;
  walletId?: string;
  version: number;
  maxTransactionUsd: number;
  dailyLimitUsd: number;
  weeklyLimitUsd: number;
  autoApproveBelowUsd: number;
  humanApprovalAboveUsd: number;
  allowedTokensJson: string;
  approvedRecipientsJson: string;
  blockedRecipientsJson: string;
  approvedContractsJson: string;
  blockUnlistedRecipients: boolean;
  operatingHoursEnabled: boolean;
  allowedHoursStart: number;
  allowedHoursEnd: number;
  emergencyLock: boolean;
  versions: FallbackPolicyVersion[];
}

export interface FallbackWallet {
  id: string;
  userId: string;
  agentId: string;
  name: string;
  description: string;
  address: string;
  network: string;
  chainId: number;
  status: string;
  usdcBalance: number;
  ethBalance: number;
  lockedUsdc: number;
  isDemo: boolean;
  lastActivityAt: string;
  createdAt: string;
  agent: FallbackAgent;
  policy: FallbackPolicy;
}

export interface FallbackProposal {
  id: string;
  walletId: string;
  agentId: string;
  userId: string;
  requestId: string;
  nonce: number;
  amount: string;
  amountUsd: number;
  token: string;
  recipient: string;
  contractAddress?: string;
  calldataHash: string;
  purpose: string;
  humanIntent?: string | null;
  network: string;
  chainId: number;
  policyVersion: number;
  policyDecision: string;
  policyChecksJson: string;
  reason: string;
  status: string;
  payloadHash: string;
  expiresAt: string;
  createdAt: string;
  updatedAt?: string;
  wallet: { name: string; address: string };
  agent: { name: string };
  approval: {
    decision: string;
    authMethod: string;
    signatureDigest: string;
    approvedAt: string;
  } | null;
  transaction: {
    txHash: string;
    isSimulated: boolean;
    signerType: string;
    blockNumber?: number;
    gasUsed?: string;
    executedAt?: string;
  } | null;
}

export interface FallbackSecurityEvent {
  id: string;
  userId?: string;
  severity: string;
  category: string;
  title: string;
  description: string;
  blockedAction: string | null;
  actor: string;
  createdAt: string;
}

export interface FallbackAuditEvent {
  id: string;
  userId?: string;
  eventType: string;
  actorType: string;
  actorId: string;
  requestId?: string | null;
  humanIntent?: string | null;
  policyVersion?: number | null;
  policyDecision?: string | null;
  humanDecision?: string | null;
  signerResult?: string | null;
  txHash?: string | null;
  summary: string;
  integrityHash: string;
  createdAt: string;
}

export interface FallbackApiKey {
  id: string;
  userId?: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scope: string;
  status: string;
  agentId: string;
  agentName: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface FallbackState {
  users: FallbackUser[];
  wallets: FallbackWallet[];
  proposals: FallbackProposal[];
  securityEvents: FallbackSecurityEvent[];
  auditEvents: FallbackAuditEvent[];
  apiKeys: FallbackApiKey[];
  agents: FallbackAgent[];
  referrals: FallbackReferral[];
}

const g = globalThis as unknown as { __separaFallbackState?: FallbackState };

function createInitialState(): FallbackState {
  const now = Date.now();
  const hrsAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const hrsFromNow = (h: number) => new Date(now + h * 3600 * 1000).toISOString();

  const demoUserId = "demo_owner_separa";
  const demoEmail = "demo@separa.security";

  const approvedVendors = [
    "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
    "0x4b9e22a7c1d880e449f12c388201a59d3e11c409",
    "0x92f04d18b7e3c55601a49e2d88b123456789abcd",
    "0x3a81e5c9f01234567890abcdef1234567890ef12",
  ];
  const blockedAddresses = [
    "0x000000000000000000000000000000000000dead",
    "0xbad0000000000000000000000000000000001337",
  ];
  const approvedContracts = [
    "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
    "0x4200000000000000000000000000000000000006",
  ];

  const agents = [
    {
      id: "ag_1",
      userId: demoUserId,
      name: "Treasury Rebalancer v2",
      description: "Autonomous liquidity & vendor settlement agent.",
      framework: "OpenAI Agents SDK",
      status: "ACTIVE",
    },
    {
      id: "ag_2",
      userId: demoUserId,
      name: "API Procurement Bot",
      description: "Pays metered inference and RPC API invoices on Base.",
      framework: "Custom MCP",
      status: "ACTIVE",
    },
    {
      id: "ag_3",
      userId: demoUserId,
      name: "Compute Cluster Settler",
      description: "Settles GPU batch compute leases with strict allowlists.",
      framework: "LangGraph",
      status: "ACTIVE",
    },
    {
      id: "ag_4",
      userId: demoUserId,
      name: "Invoice Verification Agent",
      description: "Pre-screens recurring vendor invoices under human-only bounds.",
      framework: "Claude Tool Use",
      status: "ACTIVE",
    },
  ];

  const wallets = [
    {
      id: "wal_1",
      userId: demoUserId,
      agentId: "ag_1",
      name: "Base Treasury Vault",
      description: "Primary ERC-4337 smart account for autonomous vendor settlements.",
      address: generateDeterministicSmartAddress(`${demoUserId}:treasury`),
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 6950,
      ethBalance: 0.4,
      lockedUsdc: 450,
      isDemo: true,
      lastActivityAt: hrsAgo(1.5),
      createdAt: hrsAgo(72),
      agent: agents[0],
      policy: {
        id: "pol_1",
        walletId: "wal_1",
        version: 3,
        maxTransactionUsd: 750,
        dailyLimitUsd: 1500,
        weeklyLimitUsd: 5000,
        autoApproveBelowUsd: 25,
        humanApprovalAboveUsd: 25,
        allowedTokensJson: JSON.stringify(["USDC", "ETH"]),
        approvedRecipientsJson: JSON.stringify(approvedVendors),
        blockedRecipientsJson: JSON.stringify(blockedAddresses),
        approvedContractsJson: JSON.stringify(approvedContracts),
        blockUnlistedRecipients: true,
        operatingHoursEnabled: false,
        allowedHoursStart: 6,
        allowedHoursEnd: 22,
        emergencyLock: false,
        versions: [
          {
            id: "pv_2",
            policyId: "pol_1",
            version: 2,
            previousConfigJson: JSON.stringify({ maxTransactionUsd: 500, dailyLimitUsd: 1000 }),
            newConfigJson: JSON.stringify({ maxTransactionUsd: 750, dailyLimitUsd: 1500 }),
            changeSummary: "Raised daily limit to $1,500 for allowlisted inference vendors.",
            updatedByEmail: demoEmail,
            authMethod: "OWNER_PASSWORD",
            createdAt: hrsAgo(48),
          },
          {
            id: "pv_3",
            policyId: "pol_1",
            version: 3,
            previousConfigJson: JSON.stringify({ blockUnlistedRecipients: false }),
            newConfigJson: JSON.stringify({ blockUnlistedRecipients: true }),
            changeSummary: "Enforced strict recipient allowlist (blockUnlistedRecipients = true).",
            updatedByEmail: demoEmail,
            authMethod: "OWNER_PASSWORD",
            createdAt: hrsAgo(18),
          },
        ],
      },
    },
    {
      id: "wal_2",
      userId: demoUserId,
      agentId: "ag_2",
      name: "API Inference Spend Account",
      description: "Low-latency micro-settlement wallet for RPC and LLM API credits.",
      address: generateDeterministicSmartAddress(`${demoUserId}:procurement`),
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 2400,
      ethBalance: 0,
      lockedUsdc: 120,
      isDemo: true,
      lastActivityAt: hrsAgo(3),
      createdAt: hrsAgo(64),
      agent: agents[1],
      policy: {
        id: "pol_2",
        walletId: "wal_2",
        version: 2,
        maxTransactionUsd: 250,
        dailyLimitUsd: 600,
        weeklyLimitUsd: 2000,
        autoApproveBelowUsd: 15,
        humanApprovalAboveUsd: 15,
        allowedTokensJson: JSON.stringify(["USDC"]),
        approvedRecipientsJson: JSON.stringify(approvedVendors.slice(0, 3)),
        blockedRecipientsJson: JSON.stringify(blockedAddresses),
        approvedContractsJson: JSON.stringify([approvedContracts[0]]),
        blockUnlistedRecipients: true,
        operatingHoursEnabled: false,
        allowedHoursStart: 0,
        allowedHoursEnd: 23,
        emergencyLock: false,
        versions: [],
      },
    },
    {
      id: "wal_3",
      userId: demoUserId,
      agentId: "ag_3",
      name: "GPU Compute Escrow",
      description: "High-governance wallet requiring owner approval above $50.",
      address: generateDeterministicSmartAddress(`${demoUserId}:compute`),
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 1800,
      ethBalance: 0,
      lockedUsdc: 0,
      isDemo: true,
      lastActivityAt: hrsAgo(8),
      createdAt: hrsAgo(50),
      agent: agents[2],
      policy: {
        id: "pol_3",
        walletId: "wal_3",
        version: 1,
        maxTransactionUsd: 400,
        dailyLimitUsd: 400,
        weeklyLimitUsd: 1600,
        autoApproveBelowUsd: 10,
        humanApprovalAboveUsd: 10,
        allowedTokensJson: JSON.stringify(["USDC"]),
        approvedRecipientsJson: JSON.stringify([approvedVendors[3]]),
        blockedRecipientsJson: JSON.stringify(blockedAddresses),
        approvedContractsJson: JSON.stringify([approvedContracts[0]]),
        blockUnlistedRecipients: true,
        operatingHoursEnabled: false,
        allowedHoursStart: 0,
        allowedHoursEnd: 23,
        emergencyLock: false,
        versions: [],
      },
    },
    {
      id: "wal_4",
      userId: demoUserId,
      agentId: "ag_4",
      name: "Invoice Audit Standby",
      description: "Zero-autonomous-spend verification account requiring owner funding.",
      address: generateDeterministicSmartAddress(`${demoUserId}:invoice`),
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 0,
      ethBalance: 0,
      lockedUsdc: 0,
      isDemo: true,
      lastActivityAt: hrsAgo(14),
      createdAt: hrsAgo(30),
      agent: agents[3],
      policy: {
        id: "pol_4",
        walletId: "wal_4",
        version: 1,
        maxTransactionUsd: 250,
        dailyLimitUsd: 0,
        weeklyLimitUsd: 500,
        autoApproveBelowUsd: 0,
        humanApprovalAboveUsd: 0,
        allowedTokensJson: JSON.stringify(["USDC"]),
        approvedRecipientsJson: JSON.stringify(approvedVendors),
        blockedRecipientsJson: JSON.stringify(blockedAddresses),
        approvedContractsJson: JSON.stringify([approvedContracts[0]]),
        blockUnlistedRecipients: true,
        operatingHoursEnabled: false,
        allowedHoursStart: 0,
        allowedHoursEnd: 23,
        emergencyLock: false,
        versions: [],
      },
    },
  ];

  const makeProposal = (
    id: string,
    requestId: string,
    wallet: FallbackWallet,
    nonce: number,
    amount: string,
    amountUsd: number,
    token: string,
    recipient: string,
    purpose: string,
    status: string,
    policyDecision: string,
    hoursOffset: number,
    txHash: string | null = null
  ): FallbackProposal => {
    const createdAt = hoursOffset >= 0 ? hrsAgo(hoursOffset) : hrsAgo(0.2);
    const expiresAt = hrsFromNow(16);
    const calldataHash = computeCalldataHash(`${token}:${recipient}:${amount}:${nonce}`);
    const payloadHash = computeProposalPayloadHash({
      requestId,
      amount,
      token,
      recipient,
      chainId: 8453,
      calldataHash,
      nonce,
      policyVersion: wallet.policy.version,
      expiresAtIso: expiresAt,
    });
    return {
      id,
      walletId: wallet.id,
      agentId: wallet.agentId,
      userId: demoUserId,
      requestId,
      nonce,
      amount,
      amountUsd,
      token,
      recipient,
      contractAddress: approvedContracts[0],
      calldataHash,
      purpose,
      humanIntent: "Approved vendor automation mandate Q4",
      network: "Base",
      chainId: 8453,
      policyVersion: wallet.policy.version,
      policyDecision,
      policyChecksJson: JSON.stringify([
        { rule: "EMERGENCY_LOCK", passed: true, detail: "No emergency lock active.", severity: "INFO" },
        {
          rule: policyDecision === "REJECTED" ? "RECIPIENT_ALLOWLIST" : "MAX_TRANSACTION_LIMIT",
          passed: policyDecision !== "REJECTED",
          detail:
            policyDecision === "REJECTED"
              ? "Unlisted recipient and amount above single-tx cap."
              : "Passed deterministic policy boundary verification.",
          severity: policyDecision === "REJECTED" ? "CRITICAL" : "INFO",
        },
      ]),
      reason:
        policyDecision === "REJECTED"
          ? "Blocked by policy engine: unlisted recipient and amount exceeds cap."
          : policyDecision === "AUTO_APPROVED"
          ? "Auto-approved under autonomous micro-spend threshold."
          : "Routed to Human Approval Center: requires independent owner authorization.",
      status,
      payloadHash,
      expiresAt,
      createdAt,
      updatedAt: createdAt,
      wallet: { name: wallet.name, address: wallet.address },
      agent: { name: wallet.agent.name },
      approval: null,
      transaction: txHash
        ? {
            txHash,
            isSimulated: true,
            signerType: "ERC4337_SIMULATED_SIGNER",
            blockNumber: 24880120 + nonce,
            gasUsed: "46890",
            executedAt: createdAt,
          }
        : null,
    };
  };

  const proposals = [
    makeProposal(
      "prop_p1",
      "req_demo_301",
      wallets[0],
      104,
      "240.00",
      240,
      "USDC",
      approvedVendors[0],
      "Scale H100 inference cluster capacity for nightly reasoning batch",
      "PENDING_APPROVAL",
      "HUMAN_APPROVAL_REQUIRED",
      0.4
    ),
    makeProposal(
      "prop_p2",
      "req_demo_302",
      wallets[1],
      202,
      "120.00",
      120,
      "USDC",
      approvedVendors[1],
      "Pre-fund Base Sepolia & Mainnet archive node RPC quota",
      "PENDING_APPROVAL",
      "HUMAN_APPROVAL_REQUIRED",
      0.9
    ),
    makeProposal(
      "prop_p3",
      "req_demo_303",
      wallets[0],
      105,
      "0.08",
      260,
      "ETH",
      approvedVendors[3],
      "Top up ERC-4337 paymaster ETH reserve on Base",
      "PENDING_APPROVAL",
      "HUMAN_APPROVAL_REQUIRED",
      1.6
    ),
    makeProposal(
      "prop_h1",
      "req_demo_101",
      wallets[0],
      101,
      "18.50",
      18.5,
      "USDC",
      approvedVendors[0],
      "OpenRouter inference cluster batch settlement",
      "EXECUTED",
      "AUTO_APPROVED",
      26,
      "0x9a4f7c218d4e5012bc9a7e4f1108d2234a55b901c2d3e4f5a6b7c8d9e0f1a201"
    ),
    makeProposal(
      "prop_h2",
      "req_demo_102",
      wallets[1],
      201,
      "12.00",
      12,
      "USDC",
      approvedVendors[1],
      "Alchemy Base Mainnet RPC compute units top-up",
      "EXECUTED",
      "AUTO_APPROVED",
      29,
      "0x4c1d8e992a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c202"
    ),
    makeProposal(
      "prop_h3",
      "req_demo_103",
      wallets[0],
      102,
      "320.00",
      320,
      "USDC",
      approvedVendors[2],
      "Cloudflare Workers AI edge gateway monthly invoice",
      "EXECUTED",
      "HUMAN_APPROVAL_REQUIRED",
      32,
      "0x7f8812bc34de56fa789012bc34de56fa789012bc34de56fa789012bc34de5303"
    ),
    makeProposal(
      "prop_h4",
      "req_demo_104",
      wallets[2],
      301,
      "980.00",
      980,
      "USDC",
      "0x9999888877776666555544443333222211110000",
      "Unverified external bridge liquidity transfer",
      "REJECTED",
      "REJECTED",
      36
    ),
    makeProposal(
      "prop_h5",
      "req_demo_105",
      wallets[0],
      103,
      "0.05",
      162.5,
      "ETH",
      approvedVendors[3],
      "Base sequencer gas sponsorship replenishment",
      "EXECUTED",
      "HUMAN_APPROVAL_REQUIRED",
      41,
      "0x2e66a109bc87de65fa432109bc87de65fa432109bc87de65fa432109bc87d405"
    ),
  ];

  const k1 = generateApiKey();
  const k2 = generateApiKey();

  return {
    users: [
      {
        id: demoUserId,
        email: demoEmail,
        name: "Alex Mercer (Demo Owner)",
        role: "OWNER",
        passwordHash: hashPassword("SeparaDemo2026!"),
        webauthnCredentialId: null,
        connectedWeb3Address: null,
        globalEmergencyLock: false,
        referralCode: "SEP-100420",
        referredBy: null,
        referralCount: 0,
        createdAt: hrsAgo(72),
      },
    ],
    agents,
    wallets,
    proposals,
    referrals: [],
    securityEvents: [
      {
        id: "sec_1",
        userId: demoUserId,
        severity: "HIGH",
        category: "POLICY_VIOLATION",
        title: "Blocked unlisted bridge transfer proposal",
        description:
          "Compute Cluster Settler attempted to propose 980.00 USDC to an unlisted address exceeding max tx limit.",
        blockedAction: "PROPOSE 980.00 USDC -> 0x9999...0000",
        actor: "Compute Cluster Settler",
        createdAt: hrsAgo(36),
      },
      {
        id: "sec_2",
        userId: demoUserId,
        severity: "MEDIUM",
        category: "ISOLATION_ENFORCEMENT",
        title: "Rejected direct agent access to policy endpoint",
        description:
          "An agent API credential attempted to read /api/policies configuration directly and was isolated with 403.",
        blockedAction: "GET /api/policies (Agent Key)",
        actor: "APIKey:treasury-rebalancer-prod",
        createdAt: hrsAgo(11),
      },
      {
        id: "sec_3",
        userId: demoUserId,
        severity: "INFO",
        category: "ISOLATION_ENFORCEMENT",
        title: "Isolated key boundary health check passed",
        description: "Verified zero signer credentials present in agent runtime or frontend bundle.",
        blockedAction: null,
        actor: "SEPARA Boundary Guard",
        createdAt: hrsAgo(4),
      },
    ],
    auditEvents: [
      {
        id: "aud_1",
        userId: demoUserId,
        eventType: "PROPOSAL_SUBMITTED",
        actorType: "AI_AGENT",
        actorId: "Treasury Rebalancer v2",
        requestId: "req_demo_301",
        policyVersion: 3,
        policyDecision: "HUMAN_APPROVAL_REQUIRED",
        summary: "Treasury Rebalancer v2 proposed 240.00 USDC -> awaiting human authorization.",
        integrityHash: computeAuditIntegrityHash("0xseed", "req_demo_301"),
        createdAt: hrsAgo(0.4),
      },
      {
        id: "aud_2",
        userId: demoUserId,
        eventType: "POLICY_UPDATED",
        actorType: "HUMAN_OWNER",
        actorId: demoEmail,
        policyVersion: 3,
        summary: "Owner updated Base Treasury Vault policy to v3 (enforced strict recipient allowlist).",
        integrityHash: computeAuditIntegrityHash("0xseed_policy", "v3"),
        createdAt: hrsAgo(18),
      },
      {
        id: "aud_3",
        userId: demoUserId,
        eventType: "TX_EXECUTED",
        actorType: "SECURE_SIGNER",
        actorId: "ERC4337_SIMULATED_SIGNER",
        requestId: "req_demo_103",
        policyVersion: 3,
        policyDecision: "HUMAN_APPROVAL_REQUIRED",
        humanDecision: "APPROVED",
        signerResult: "EXECUTED_SIMULATED_USEROP",
        txHash: "0x7f8812bc34de56fa789012bc34de56fa789012bc34de56fa789012bc34de5303",
        summary: "Executed 320.00 USDC to 0x92f04d18... (Simulated Base ERC-4337 UserOp).",
        integrityHash: computeAuditIntegrityHash("0xseed_tx", "req_demo_103"),
        createdAt: hrsAgo(32),
      },
    ],
    apiKeys: [
      {
        id: "key_1",
        userId: demoUserId,
        name: "treasury-rebalancer-prod",
        keyPrefix: k1.keyPrefix,
        keyHash: k1.keyHash,
        scope: "PROPOSE_ONLY",
        status: "ACTIVE",
        agentId: "ag_1",
        agentName: "Treasury Rebalancer v2",
        lastUsedAt: hrsAgo(0.4),
        createdAt: hrsAgo(48),
      },
      {
        id: "key_2",
        userId: demoUserId,
        name: "api-procurement-mcp",
        keyPrefix: k2.keyPrefix,
        keyHash: k2.keyHash,
        scope: "PROPOSE_ONLY",
        status: "ACTIVE",
        agentId: "ag_2",
        agentName: "API Procurement Bot",
        lastUsedAt: hrsAgo(1.2),
        createdAt: hrsAgo(48),
      },
    ],
  };
}

export function getFallbackState(): FallbackState {
  if (!g.__separaFallbackState) {
    g.__separaFallbackState = createInitialState();
  }
  return g.__separaFallbackState;
}

export function resetFallbackState() {
  g.__separaFallbackState = createInitialState();
  return g.__separaFallbackState;
}

export function findOrCreateFallbackUser(
  email: string,
  name?: string,
  password?: string,
  forcedId?: string
) {
  const state = getFallbackState();
  const norm = email.toLowerCase().trim();
  const existing = state.users.find((u) => u.email === norm || (forcedId && u.id === forcedId));
  if (existing) return existing;

  const newId = forcedId || `usr_${crypto.randomBytes(6).toString("hex")}`;
  const refHash = crypto.createHash("sha256").update(`separa-ref:${newId}`).digest();
  const refNum = (refHash.readUInt32BE(0) % 900000) + 100000;

  const user: FallbackUser = {
    id: newId,
    email: norm,
    name: name?.trim() || norm.split("@")[0],
    role: "OWNER",
    passwordHash: password ? hashPassword(password) : "SUPABASE_MANAGED",
    webauthnCredentialId: null,
    connectedWeb3Address: null,
    globalEmergencyLock: false,
    referralCode: `SEP-${refNum}`,
    referredBy: null,
    referralCount: 0,
    createdAt: new Date().toISOString(),
  };
  state.users.push(user);
  return user;
}

export function verifyFallbackPassword(user: FallbackUser, password: string) {
  return verifyPassword(password, user.passwordHash);
}

export function getFallbackDashboard(user: {
  id: string;
  email: string;
  name: string;
  role: string;
  globalEmergencyLock: boolean;
}) {
  const state = getFallbackState();
  const isDemoUser = user.email === "demo@separa.security";
  const userWallets = state.wallets.filter((w) => w.userId === user.id);
  const userProposals = state.proposals.filter((p) => p.userId === user.id);
  const userSecurityEvents = state.securityEvents.filter((s) => s.userId === user.id);
  const pendingProposals = userProposals.filter((p) => p.status === "PENDING_APPROVAL");

  let totalBalanceUsd = 0;
  let totalUsdc = 0;
  let totalEth = 0;
  let totalLockedUsdc = 0;
  let totalDailyLimitUsd = 0;
  let totalDailyRemainingUsd = 0;
  let activeAgentsCount = 0;

  const walletSummaries = userWallets.map((w) => {
    const balanceUsd =
      w.usdcBalance * DEMO_TOKEN_PRICES_USD.USDC +
      w.ethBalance * DEMO_TOKEN_PRICES_USD.ETH;
    const dailyLimit = w.policy?.dailyLimitUsd ?? 0;
    const spentTodayUsd = userProposals
      .filter(
        (p) =>
          p.walletId === w.id &&
          p.status === "EXECUTED" &&
          Date.now() - new Date(p.createdAt).getTime() < 24 * 3600 * 1000
      )
      .reduce((sum, p) => sum + p.amountUsd, 0);
    const dailyRemaining =
      w.status === "ACTIVE" && !w.policy?.emergencyLock && !user.globalEmergencyLock
        ? Math.max(0, dailyLimit - spentTodayUsd)
        : 0;

    const walletExec = userProposals.filter(
      (p) => p.walletId === w.id && p.status === "EXECUTED"
    );
    const spentVolumeUsd = walletExec.reduce((sum, p) => sum + p.amountUsd, 0);

    totalBalanceUsd += balanceUsd;
    totalUsdc += w.usdcBalance;
    totalEth += w.ethBalance;
    totalLockedUsdc += w.lockedUsdc;
    if (w.status === "ACTIVE") {
      activeAgentsCount += 1;
      totalDailyLimitUsd += dailyLimit;
      totalDailyRemainingUsd += dailyRemaining;
    }

    return {
      ...w,
      balanceUsd,
      spentTodayUsd,
      spentWeekUsd: spentVolumeUsd,
      dailyRemainingUsd: dailyRemaining,
      txCount: walletExec.length,
      proposalCount: userProposals.filter((p) => p.walletId === w.id).length,
      spentVolumeUsd,
    };
  });

  return {
    user,
    demoMode: isDemoUser,
    demoPrices: DEMO_TOKEN_PRICES_USD,
    metrics: {
      totalBalanceUsd,
      totalUsdc,
      totalEth,
      totalLockedUsdc,
      availableDailyLimitUsd: totalDailyRemainingUsd,
      totalDailyLimitUsd,
      activeAgentsCount,
      pendingApprovalsCount: pendingProposals.length,
      protectedTransactionsCount: (isDemoUser ? 120 : 0) + userProposals.length,
    },
    wallets: walletSummaries,
    pendingProposals,
    recentProposals: userProposals,
    transactions: userProposals
      .filter((p) => p.transaction)
      .map((p) => ({ ...p.transaction, walletId: p.walletId, amountUsd: p.amountUsd })),
    securityEvents: userSecurityEvents,
  };
}

export function approveFallbackProposal(params: {
  proposalId: string;
  userId: string;
  decision: "APPROVED" | "REJECTED";
  authMethod: string;
  reason?: string;
}) {
  const state = getFallbackState();
  const prop = state.proposals.find((p) => p.id === params.proposalId && p.userId === params.userId);
  if (!prop || prop.status !== "PENDING_APPROVAL") {
    return { ok: false, error: "Proposal not found or already resolved." };
  }

  const sig = signApprovalBinding({
    proposalId: prop.id,
    userId: params.userId,
    payloadHash: prop.payloadHash,
    decision: params.decision,
    authMethod: params.authMethod,
  });

  prop.approval = {
    decision: params.decision,
    authMethod: params.authMethod,
    signatureDigest: sig,
    approvedAt: new Date().toISOString(),
  };

  if (params.decision === "REJECTED") {
    prop.status = "REJECTED";
    prop.reason = params.reason || "Rejected by human owner.";
    state.auditEvents.unshift({
      id: `aud_${Date.now()}`,
      userId: params.userId,
      eventType: "APPROVAL_REJECTED",
      actorType: "HUMAN_OWNER",
      actorId: params.userId,
      requestId: prop.requestId,
      policyVersion: prop.policyVersion,
      humanDecision: "REJECTED",
      summary: `Owner rejected ${prop.requestId}.`,
      integrityHash: computeAuditIntegrityHash("0xfb", prop.requestId),
      createdAt: new Date().toISOString(),
    });
    return { ok: true, status: "REJECTED", signatureDigest: sig };
  }

  const txHash = computeDeterministicTxHash(`${prop.requestId}:${prop.payloadHash}`);
  prop.status = "EXECUTED";
  prop.reason = `Cryptographically bound owner approval granted (${params.authMethod}).`;
  prop.transaction = {
    txHash,
    isSimulated: true,
    signerType: "ERC4337_SIMULATED_SIGNER",
    blockNumber: 24891234,
    gasUsed: "48210",
    executedAt: new Date().toISOString(),
  };

  const wallet = state.wallets.find((w) => w.id === prop.walletId);
  if (wallet) {
    if (prop.token === "USDC") wallet.usdcBalance = Math.max(0, wallet.usdcBalance - Number(prop.amount));
    else wallet.ethBalance = Math.max(0, wallet.ethBalance - Number(prop.amount));
  }

  state.auditEvents.unshift({
    id: `aud_${Date.now()}`,
    userId: params.userId,
    eventType: "TX_EXECUTED",
    actorType: "SECURE_SIGNER",
    actorId: "ERC4337_SIMULATED_SIGNER",
    requestId: prop.requestId,
    policyVersion: prop.policyVersion,
    humanDecision: "APPROVED",
    txHash,
    summary: `Executed ${prop.amount} ${prop.token} for ${prop.requestId} (Simulated).`,
    integrityHash: computeAuditIntegrityHash("0xfb", txHash),
    createdAt: new Date().toISOString(),
  });

  return {
    ok: true,
    status: "EXECUTED",
    txHash,
    signatureDigest: sig,
    boundPayloadHash: prop.payloadHash,
  };
}
