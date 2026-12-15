import { prisma } from "@/lib/prisma";
import {
  computeAuditIntegrityHash,
  computeCalldataHash,
  computeProposalPayloadHash,
  generateApiKey,
  generateDeterministicSmartAddress,
  hashPassword,
} from "@/lib/crypto";

export const DEMO_EMAIL = "demo@separa.security";
export const DEMO_PASSWORD = "SeparaDemo2026!";

export async function ensureDemoUserSeeded() {
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
  });
  if (existing) return existing;

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: "Alex Mercer (Demo Owner)",
      passwordHash: hashPassword(DEMO_PASSWORD),
      role: "OWNER",
      globalEmergencyLock: false,
    },
  });

  await seedUserWorkspace(user.id, user.email, true);
  return user;
}

export async function seedUserWorkspace(userId: string, userEmail: string, isDemoUser = false) {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000);
  const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3600 * 1000);

  // Create 4 Autonomous Agents
  const agent1 = await prisma.agent.create({
    data: {
      userId,
      name: "Treasury Rebalancer v2",
      description: "Autonomous liquidity & vendor settlement agent operating within ERC-7715 bounds.",
      framework: "OpenAI Agents SDK",
      status: "ACTIVE",
    },
  });

  const agent2 = await prisma.agent.create({
    data: {
      userId,
      name: "API Procurement Bot",
      description: "Pays metered inference, RPC, and SaaS API invoices on Base.",
      framework: "Custom MCP",
      status: "ACTIVE",
    },
  });

  const agent3 = await prisma.agent.create({
    data: {
      userId,
      name: "Compute Cluster Settler",
      description: "Settles GPU batch compute leases with strict counterparty allowlists.",
      framework: "LangGraph",
      status: "ACTIVE",
    },
  });

  const agent4 = await prisma.agent.create({
    data: {
      userId,
      name: "Invoice Verification Agent",
      description: "Pre-screens recurring vendor invoices under human-only approval bounds.",
      framework: "Claude Tool Use",
      status: "ACTIVE",
    },
  });

  // Create 4 Agent Wallets totaling exactly $12,450.00 (at demo prices: USDC=$1, ETH=$3,250)
  // Wallet 1: 6950 USDC + 0.40 ETH ($1300) = $8,250.00
  // Wallet 2: 2400 USDC = $2,400.00
  // Wallet 3: 1800 USDC = $1,800.00
  // Wallet 4: 0 USDC = $0.00 (approval-gated standby)
  // Total = $12,450.00
  const addr1 = generateDeterministicSmartAddress(`${userId}:treasury`);
  const addr2 = generateDeterministicSmartAddress(`${userId}:procurement`);
  const addr3 = generateDeterministicSmartAddress(`${userId}:compute`);
  const addr4 = generateDeterministicSmartAddress(`${userId}:invoice`);

  const wallet1 = await prisma.agentWallet.create({
    data: {
      userId,
      agentId: agent1.id,
      name: "Base Treasury Vault",
      description: "Primary ERC-4337 smart account for autonomous vendor settlements.",
      address: addr1,
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 6950.0,
      ethBalance: 0.4,
      lockedUsdc: 450.0,
      isDemo: true,
      lastActivityAt: hoursAgo(1.5),
    },
  });

  const wallet2 = await prisma.agentWallet.create({
    data: {
      userId,
      agentId: agent2.id,
      name: "API Inference Spend Account",
      description: "Low-latency micro-settlement wallet for RPC and LLM API credits.",
      address: addr2,
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 2400.0,
      ethBalance: 0.0,
      lockedUsdc: 120.0,
      isDemo: true,
      lastActivityAt: hoursAgo(3),
    },
  });

  const wallet3 = await prisma.agentWallet.create({
    data: {
      userId,
      agentId: agent3.id,
      name: "GPU Compute Escrow",
      description: "High-governance wallet requiring owner approval above $50.",
      address: addr3,
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 1800.0,
      ethBalance: 0.0,
      lockedUsdc: 0.0,
      isDemo: true,
      lastActivityAt: hoursAgo(8),
    },
  });

  const wallet4 = await prisma.agentWallet.create({
    data: {
      userId,
      agentId: agent4.id,
      name: "Invoice Audit Standby",
      description: "Zero-autonomous-spend verification account requiring owner funding.",
      address: addr4,
      network: "Base",
      chainId: 8453,
      status: "ACTIVE",
      usdcBalance: 0.0,
      ethBalance: 0.0,
      lockedUsdc: 0.0,
      isDemo: true,
      lastActivityAt: hoursAgo(14),
    },
  });

  const approvedVendors = [
    "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2", // OpenRouter / Inference Billing
    "0x4b9e22a7c1d880e449f12c388201a59d3e11c409", // Alchemy Base RPC Treasury
    "0x92f04d18b7e3c55601a49e2d88b123456789abcd", // Cloudflare Workers Settlement
    "0x3a81e5c9f01234567890abcdef1234567890ef12", // AWS / Cloud Credits Escrow
  ];
  const blockedAddresses = [
    "0x000000000000000000000000000000000000dead",
    "0xbad0000000000000000000000000000000001337",
  ];
  const approvedContracts = [
    "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", // Base USDC
    "0x4200000000000000000000000000000000000006", // Base WETH
  ];

  // Create Wallet Policies (daily limits sum to $2,500.00 across the 3 active wallets!)
  const policy1 = await prisma.walletPolicy.create({
    data: {
      walletId: wallet1.id,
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
      updatedByUserId: userId,
    },
  });

  await prisma.walletPolicy.create({
    data: {
      walletId: wallet2.id,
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
      updatedByUserId: userId,
    },
  });

  await prisma.walletPolicy.create({
    data: {
      walletId: wallet3.id,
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
      updatedByUserId: userId,
    },
  });

  await prisma.walletPolicy.create({
    data: {
      walletId: wallet4.id,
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
      updatedByUserId: userId,
    },
  });

  // Policy Version History for Wallet 1
  await prisma.policyVersion.createMany({
    data: [
      {
        policyId: policy1.id,
        version: 2,
        previousConfigJson: JSON.stringify({ maxTransactionUsd: 500, dailyLimitUsd: 1000, autoApproveBelowUsd: 10 }),
        newConfigJson: JSON.stringify({ maxTransactionUsd: 750, dailyLimitUsd: 1500, autoApproveBelowUsd: 25 }),
        changeSummary: "Raised daily limit to $1,500 and auto-approval cap to $25 for allowlisted inference vendors.",
        updatedByEmail: userEmail,
        authMethod: "OWNER_PASSWORD",
        createdAt: hoursAgo(48),
      },
      {
        policyId: policy1.id,
        version: 3,
        previousConfigJson: JSON.stringify({ blockUnlistedRecipients: false }),
        newConfigJson: JSON.stringify({ blockUnlistedRecipients: true }),
        changeSummary: "Enforced strict recipient allowlist (blockUnlistedRecipients = true).",
        updatedByEmail: userEmail,
        authMethod: "OWNER_PASSWORD",
        createdAt: hoursAgo(18),
      },
    ],
  });

  // Create Demo API Keys (only hash is stored)
  const key1 = generateApiKey();
  await prisma.aPIKey.create({
    data: {
      userId,
      agentId: agent1.id,
      name: "treasury-rebalancer-prod",
      keyPrefix: key1.keyPrefix,
      keyHash: key1.keyHash,
      scope: "PROPOSE_ONLY",
      status: "ACTIVE",
      lastUsedAt: hoursAgo(0.4),
    },
  });

  const key2 = generateApiKey();
  await prisma.aPIKey.create({
    data: {
      userId,
      agentId: agent2.id,
      name: "api-procurement-mcp",
      keyPrefix: key2.keyPrefix,
      keyHash: key2.keyHash,
      scope: "PROPOSE_ONLY",
      status: "ACTIVE",
      lastUsedAt: hoursAgo(1.2),
    },
  });

  // Historical executed & rejected transactions (created >25 hours ago so today's available limit stays $2,500.00!)
  const pastTxs = [
    {
      requestId: `req_${userId.slice(-4)}_101`,
      wallet: wallet1,
      agent: agent1,
      nonce: 101,
      amount: "18.50",
      amountUsd: 18.5,
      token: "USDC",
      recipient: approvedVendors[0],
      purpose: "OpenRouter inference cluster batch settlement",
      decision: "AUTO_APPROVED",
      status: "EXECUTED",
      hoursBack: 26,
      txHash: "0x9a4f7c218d4e5012bc9a7e4f1108d2234a55b901c2d3e4f5a6b7c8d9e0f1a201",
    },
    {
      requestId: `req_${userId.slice(-4)}_102`,
      wallet: wallet2,
      agent: agent2,
      nonce: 201,
      amount: "12.00",
      amountUsd: 12.0,
      token: "USDC",
      recipient: approvedVendors[1],
      purpose: "Alchemy Base Mainnet RPC compute units top-up",
      decision: "AUTO_APPROVED",
      status: "EXECUTED",
      hoursBack: 29,
      txHash: "0x4c1d8e992a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c202",
    },
    {
      requestId: `req_${userId.slice(-4)}_103`,
      wallet: wallet1,
      agent: agent1,
      nonce: 102,
      amount: "320.00",
      amountUsd: 320.0,
      token: "USDC",
      recipient: approvedVendors[2],
      purpose: "Cloudflare Workers AI edge gateway monthly invoice",
      decision: "HUMAN_APPROVAL_REQUIRED",
      status: "EXECUTED",
      hoursBack: 32,
      txHash: "0x7f8812bc34de56fa789012bc34de56fa789012bc34de56fa789012bc34de5303",
    },
    {
      requestId: `req_${userId.slice(-4)}_104`,
      wallet: wallet3,
      agent: agent3,
      nonce: 301,
      amount: "980.00",
      amountUsd: 980.0,
      token: "USDC",
      recipient: "0x9999888877776666555544443333222211110000",
      purpose: "Unverified external bridge liquidity transfer",
      decision: "REJECTED",
      status: "REJECTED",
      hoursBack: 36,
      txHash: null,
    },
    {
      requestId: `req_${userId.slice(-4)}_105`,
      wallet: wallet1,
      agent: agent1,
      nonce: 103,
      amount: "0.05",
      amountUsd: 162.5,
      token: "ETH",
      recipient: approvedVendors[3],
      purpose: "Base sequencer gas sponsorship replenishment",
      decision: "HUMAN_APPROVAL_REQUIRED",
      status: "EXECUTED",
      hoursBack: 41,
      txHash: "0x2e66a109bc87de65fa432109bc87de65fa432109bc87de65fa432109bc87d405",
    },
  ];

  for (const item of pastTxs) {
    const expiresAt = new Date(hoursAgo(item.hoursBack).getTime() + 3600 * 1000);
    const calldataHash = computeCalldataHash(`${item.token}:${item.recipient}:${item.amount}:${item.nonce}`);
    const payloadHash = computeProposalPayloadHash({
      requestId: item.requestId,
      amount: item.amount,
      token: item.token,
      recipient: item.recipient,
      chainId: 8453,
      calldataHash,
      nonce: item.nonce,
      policyVersion: 3,
      expiresAtIso: expiresAt.toISOString(),
    });

    const proposal = await prisma.paymentProposal.create({
      data: {
        walletId: item.wallet.id,
        agentId: item.agent.id,
        userId,
        requestId: item.requestId,
        nonce: item.nonce,
        amount: item.amount,
        amountUsd: item.amountUsd,
        token: item.token,
        recipient: item.recipient,
        contractAddress: approvedContracts[0],
        calldataHash,
        purpose: item.purpose,
        humanIntent: "Approved vendor automation mandate Q4",
        network: "Base",
        chainId: 8453,
        policyVersion: 3,
        policyDecision: item.decision,
        policyChecksJson: JSON.stringify([
          {
            rule: "EMERGENCY_LOCK",
            passed: true,
            detail: "No emergency lock active.",
            severity: "INFO",
          },
          {
            rule: item.decision === "REJECTED" ? "RECIPIENT_ALLOWLIST" : "MAX_TRANSACTION_LIMIT",
            passed: item.decision !== "REJECTED",
            detail:
              item.decision === "REJECTED"
                ? "Unlisted recipient and amount above $400 single-tx cap."
                : "Passed policy boundary verification.",
            severity: item.decision === "REJECTED" ? "CRITICAL" : "INFO",
          },
        ]),
        reason:
          item.decision === "REJECTED"
            ? "Blocked by policy engine: unlisted recipient and amount exceeds $400 cap."
            : item.decision === "AUTO_APPROVED"
            ? "Auto-approved under autonomous micro-spend threshold."
            : "Executed following independent human owner authorization.",
        status: item.status,
        payloadHash,
        expiresAt,
        createdAt: hoursAgo(item.hoursBack),
      },
    });

    if (item.txHash) {
      await prisma.transaction.create({
        data: {
          proposalId: proposal.id,
          walletId: item.wallet.id,
          userId,
          txHash: item.txHash,
          network: "Base",
          chainId: 8453,
          token: item.token,
          amount: item.amount,
          amountUsd: item.amountUsd,
          recipient: item.recipient,
          status: "EXECUTED",
          signerType: "ERC4337_SIMULATED_SIGNER",
          isSimulated: true,
          blockNumber: 24880120 + item.nonce,
          gasUsed: "46890",
          executedAt: hoursAgo(item.hoursBack),
          createdAt: hoursAgo(item.hoursBack),
        },
      });
    }
  }

  // Create EXACTLY 3 Pending Approval Proposals ("Pending Approvals: 03")
  const pendingItems = [
    {
      requestId: `req_${userId.slice(-4)}_301`,
      wallet: wallet1,
      agent: agent1,
      nonce: 104,
      amount: "240.00",
      amountUsd: 240.0,
      token: "USDC",
      recipient: approvedVendors[0],
      purpose: "Scale H100 inference cluster capacity for nightly reasoning batch",
      humanIntent: "Authorize Q4 inference scaling budget up to $300/batch",
      hoursOld: 0.4,
      expiresHours: 12,
    },
    {
      requestId: `req_${userId.slice(-4)}_302`,
      wallet: wallet2,
      agent: agent2,
      nonce: 202,
      amount: "120.00",
      amountUsd: 120.0,
      token: "USDC",
      recipient: approvedVendors[1],
      purpose: "Pre-fund Base Sepolia & Mainnet archive node RPC quota",
      humanIntent: "Maintain RPC SLA continuity",
      hoursOld: 0.9,
      expiresHours: 18,
    },
    {
      requestId: `req_${userId.slice(-4)}_303`,
      wallet: wallet1,
      agent: agent1,
      nonce: 105,
      amount: "0.08",
      amountUsd: 260.0,
      token: "ETH",
      recipient: approvedVendors[3],
      purpose: "Top up ERC-4337 paymaster ETH reserve on Base",
      humanIntent: "Keep paymaster sponsored UserOp gas funded",
      hoursOld: 1.6,
      expiresHours: 24,
    },
  ];

  for (const p of pendingItems) {
    const expiresAt = hoursFromNow(p.expiresHours);
    const calldataHash = computeCalldataHash(`${p.token}:${p.recipient}:${p.amount}:${p.nonce}`);
    const payloadHash = computeProposalPayloadHash({
      requestId: p.requestId,
      amount: p.amount,
      token: p.token,
      recipient: p.recipient,
      chainId: 8453,
      calldataHash,
      nonce: p.nonce,
      policyVersion: p.wallet.id === wallet1.id ? 3 : 2,
      expiresAtIso: expiresAt.toISOString(),
    });

    const proposal = await prisma.paymentProposal.create({
      data: {
        walletId: p.wallet.id,
        agentId: p.agent.id,
        userId,
        requestId: p.requestId,
        nonce: p.nonce,
        amount: p.amount,
        amountUsd: p.amountUsd,
        token: p.token,
        recipient: p.recipient,
        contractAddress: approvedContracts[0],
        calldataHash,
        purpose: p.purpose,
        humanIntent: p.humanIntent,
        network: "Base",
        chainId: 8453,
        policyVersion: p.wallet.id === wallet1.id ? 3 : 2,
        policyDecision: "HUMAN_APPROVAL_REQUIRED",
        policyChecksJson: JSON.stringify([
          { rule: "EMERGENCY_LOCK", passed: true, detail: "No emergency lock active.", severity: "INFO" },
          { rule: "WALLET_AND_AGENT_STATUS", passed: true, detail: "Wallet and agent are ACTIVE.", severity: "INFO" },
          { rule: "RECIPIENT_ALLOWLIST", passed: true, detail: "Recipient is in approved allowlist.", severity: "INFO" },
          { rule: "MAX_TRANSACTION_LIMIT", passed: true, detail: `$${p.amountUsd.toFixed(2)} is within single-tx cap.`, severity: "INFO" },
          { rule: "DAILY_SPENDING_LIMIT", passed: true, detail: "Within daily allowance.", severity: "INFO" },
          {
            rule: "HUMAN_APPROVAL_REQUIRED",
            passed: true,
            detail: `Amount $${p.amountUsd.toFixed(2)} exceeds autonomous threshold and requires independent human approval.`,
            severity: "WARNING",
          },
        ]),
        reason: `Routed to Human Approval Center: $${p.amountUsd.toFixed(2)} exceeds autonomous cap.`,
        status: "PENDING_APPROVAL",
        payloadHash,
        expiresAt,
        createdAt: hoursAgo(p.hoursOld),
      },
    });

    await prisma.auditEvent.create({
      data: {
        userId,
        walletId: p.wallet.id,
        proposalId: proposal.id,
        requestId: p.requestId,
        eventType: "PROPOSAL_SUBMITTED",
        actorType: "AI_AGENT",
        actorId: p.agent.name,
        humanIntent: p.humanIntent,
        agentRequestJson: JSON.stringify({
          amount: p.amount,
          token: p.token,
          recipient: p.recipient,
          purpose: p.purpose,
          nonce: p.nonce,
        }),
        policyVersion: proposal.policyVersion,
        policyDecision: "HUMAN_APPROVAL_REQUIRED",
        summary: `${p.agent.name} proposed ${p.amount} ${p.token} ($${p.amountUsd.toFixed(2)}) -> awaiting human authorization.`,
        integrityHash: computeAuditIntegrityHash("0xseed", `${p.requestId}:${payloadHash}`),
        createdAt: hoursAgo(p.hoursOld),
      },
    });
  }

  // Seed Security Events
  await prisma.securityEvent.createMany({
    data: [
      {
        userId,
        walletId: wallet3.id,
        severity: "HIGH",
        category: "POLICY_VIOLATION",
        title: "Blocked unlisted bridge transfer proposal",
        description: "Compute Cluster Settler attempted to propose 980.00 USDC to an unlisted address exceeding max tx limit.",
        blockedAction: "PROPOSE 980.00 USDC -> 0x9999...0000",
        actor: "Compute Cluster Settler",
        resolved: true,
        createdAt: hoursAgo(36),
      },
      {
        userId,
        walletId: wallet1.id,
        severity: "INFO",
        category: "ISOLATION_ENFORCEMENT",
        title: "Isolated key boundary health check passed",
        description: "Verified zero signer credentials present in agent runtime or frontend bundle.",
        blockedAction: null,
        actor: "SEPARA Boundary Guard",
        resolved: true,
        createdAt: hoursAgo(4),
      },
      ...(isDemoUser
        ? [
            {
              userId,
              walletId: wallet1.id,
              severity: "MEDIUM",
              category: "ISOLATION_ENFORCEMENT",
              title: "Rejected direct agent access to policy endpoint",
              description: "An agent API credential attempted to read /api/policies configuration directly and was isolated with 403.",
              blockedAction: "GET /api/policies (Agent Key)",
              actor: "APIKey:treasury-rebalancer-prod",
              resolved: true,
              createdAt: hoursAgo(11),
            },
          ]
        : []),
    ],
  });

  // Seed initial audit events for past transactions
  await prisma.auditEvent.create({
    data: {
      userId,
      walletId: wallet1.id,
      eventType: "POLICY_UPDATED",
      actorType: "HUMAN_OWNER",
      actorId: userEmail,
      policyVersion: 3,
      summary: "Owner updated Base Treasury Vault policy to v3 (enforced strict recipient allowlist).",
      integrityHash: computeAuditIntegrityHash("0xseed_policy", `${userId}:v3`),
      createdAt: hoursAgo(18),
    },
  });
}

export async function resetDemoEnvironment(userId: string, userEmail: string) {
  await prisma.$transaction([
    prisma.auditEvent.deleteMany({ where: { userId } }),
    prisma.securityEvent.deleteMany({ where: { userId } }),
    prisma.transaction.deleteMany({ where: { userId } }),
    prisma.humanApproval.deleteMany({ where: { userId } }),
    prisma.paymentProposal.deleteMany({ where: { userId } }),
    prisma.aPIKey.deleteMany({ where: { userId } }),
    prisma.agentWallet.deleteMany({ where: { userId } }),
    prisma.agent.deleteMany({ where: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { globalEmergencyLock: false } }),
  ]);

  await seedUserWorkspace(userId, userEmail, userEmail === DEMO_EMAIL);
}
