import { prisma } from "@/lib/prisma";
import { DEMO_TOKEN_PRICES_USD } from "@/lib/crypto";

export interface PolicyCheckItem {
  rule: string;
  passed: boolean;
  detail: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
}

export interface PolicyEvaluationResult {
  decision: "AUTO_APPROVED" | "HUMAN_APPROVAL_REQUIRED" | "REJECTED";
  reason: string;
  checks: PolicyCheckItem[];
  amountUsd: number;
  policyVersion: number;
}

export function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function getWalletSpendingStats(walletId: string) {
  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  const startOfWeek = new Date(startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000);

  const recentTx = await prisma.transaction.findMany({
    where: {
      walletId,
      status: { in: ["EXECUTED", "APPROVED"] },
      createdAt: { gte: startOfWeek },
    },
    select: {
      amountUsd: true,
      createdAt: true,
    },
  });

  let spentTodayUsd = 0;
  let spentWeekUsd = 0;

  for (const tx of recentTx) {
    spentWeekUsd += tx.amountUsd;
    if (tx.createdAt >= startOfDay) {
      spentTodayUsd += tx.amountUsd;
    }
  }

  return { spentTodayUsd, spentWeekUsd };
}

export async function evaluatePaymentProposal(input: {
  walletId: string;
  amount: string;
  token: string;
  recipient: string;
  contractAddress?: string | null;
  now?: Date;
}): Promise<PolicyEvaluationResult> {
  const now = input.now ?? new Date();
  const checks: PolicyCheckItem[] = [];

  const wallet = await prisma.agentWallet.findUnique({
    where: { id: input.walletId },
    include: {
      policy: true,
      agent: true,
      user: {
        select: { globalEmergencyLock: true },
      },
    },
  });

  if (!wallet || !wallet.policy) {
    return {
      decision: "REJECTED",
      reason: "Fail-closed: wallet or policy configuration not found.",
      checks: [
        {
          rule: "WALLET_POLICY_EXISTS",
          passed: false,
          detail: "Target agent wallet or attached policy could not be resolved.",
          severity: "CRITICAL",
        },
      ],
      amountUsd: 0,
      policyVersion: 0,
    };
  }

  const policy = wallet.policy;
  const tokenUpper = input.token.toUpperCase();
  const unitPrice = DEMO_TOKEN_PRICES_USD[tokenUpper] ?? 0;
  const numericAmount = Number(input.amount);
  const amountUsd = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount * unitPrice : 0;

  // 1. Global & Wallet Emergency Lock
  if (wallet.user.globalEmergencyLock || policy.emergencyLock) {
    checks.push({
      rule: "EMERGENCY_LOCK",
      passed: false,
      detail: wallet.user.globalEmergencyLock
        ? "Global Emergency Lock is active. All autonomous proposals are halted."
        : "Wallet Emergency Spending Lock is enabled.",
      severity: "CRITICAL",
    });
  } else {
    checks.push({
      rule: "EMERGENCY_LOCK",
      passed: true,
      detail: "No emergency spending lock active.",
      severity: "INFO",
    });
  }

  // 2. Wallet & Agent Lifecycle Status
  const lifecycleOk = wallet.status === "ACTIVE" && wallet.agent.status === "ACTIVE";
  checks.push({
    rule: "WALLET_AND_AGENT_STATUS",
    passed: lifecycleOk,
    detail: lifecycleOk
      ? `Wallet (${wallet.status}) and Agent (${wallet.agent.status}) are active.`
      : `Blocked: Wallet is ${wallet.status}, Agent is ${wallet.agent.status}.`,
    severity: lifecycleOk ? "INFO" : "CRITICAL",
  });

  // 3. Amount & Token Validity
  const allowedTokens = safeJsonArray(policy.allowedTokensJson).map((t) => t.toUpperCase());
  const tokenAllowed = allowedTokens.includes(tokenUpper) && unitPrice > 0 && Number.isFinite(numericAmount) && numericAmount > 0;
  checks.push({
    rule: "ALLOWED_TOKEN",
    passed: tokenAllowed,
    detail: tokenAllowed
      ? `${tokenUpper} is permitted (${numericAmount} ${tokenUpper} ≈ $${amountUsd.toFixed(2)} demo USD).`
      : `${tokenUpper} or amount "${input.amount}" is not permitted by policy allowlist [${allowedTokens.join(", ")}].`,
    severity: tokenAllowed ? "INFO" : "CRITICAL",
  });

  // 4. Blocked Recipients Check
  const recipientNorm = input.recipient.trim().toLowerCase();
  const blockedRecipients = safeJsonArray(policy.blockedRecipientsJson).map((r) => r.toLowerCase());
  const isBlocked = blockedRecipients.includes(recipientNorm);
  checks.push({
    rule: "BLOCKED_RECIPIENTS",
    passed: !isBlocked,
    detail: isBlocked
      ? `Recipient ${input.recipient} is explicitly blocklisted.`
      : "Recipient is not on the blocked list.",
    severity: isBlocked ? "CRITICAL" : "INFO",
  });

  // 5. Approved Recipients / Allowlist Check
  const approvedRecipients = safeJsonArray(policy.approvedRecipientsJson).map((r) => r.toLowerCase());
  const isApprovedRecipient = approvedRecipients.includes(recipientNorm);
  const recipientAllowed = !policy.blockUnlistedRecipients || isApprovedRecipient;
  checks.push({
    rule: "RECIPIENT_ALLOWLIST",
    passed: recipientAllowed,
    detail: isApprovedRecipient
      ? "Recipient matched approved allowlist."
      : policy.blockUnlistedRecipients
      ? `Unlisted recipient ${input.recipient} blocked by policy.`
      : "Unlisted recipients allowed (requires human review if above auto-approve).",
    severity: recipientAllowed ? "INFO" : "CRITICAL",
  });

  // 6. Approved Contracts Check
  const approvedContracts = safeJsonArray(policy.approvedContractsJson).map((c) => c.toLowerCase());
  const contractNorm = input.contractAddress?.trim().toLowerCase();
  const contractOk =
    !contractNorm ||
    approvedContracts.length === 0 ||
    approvedContracts.includes(contractNorm);
  checks.push({
    rule: "APPROVED_CONTRACTS",
    passed: contractOk,
    detail: contractOk
      ? contractNorm
        ? `Contract ${input.contractAddress} is permitted.`
        : "Direct token transfer (no external contract call)."
      : `Contract ${input.contractAddress} is not in approved contracts allowlist.`,
    severity: contractOk ? "INFO" : "CRITICAL",
  });

  // 7. Operating Hours Check (UTC)
  let hoursOk = true;
  if (policy.operatingHoursEnabled) {
    const hourUtc = now.getUTCHours();
    if (policy.allowedHoursStart <= policy.allowedHoursEnd) {
      hoursOk = hourUtc >= policy.allowedHoursStart && hourUtc <= policy.allowedHoursEnd;
    } else {
      hoursOk = hourUtc >= policy.allowedHoursStart || hourUtc <= policy.allowedHoursEnd;
    }
  }
  checks.push({
    rule: "OPERATING_HOURS",
    passed: hoursOk,
    detail: policy.operatingHoursEnabled
      ? hoursOk
        ? `Current UTC hour (${now.getUTCHours()}:00) is within ${policy.allowedHoursStart}:00-${policy.allowedHoursEnd}:00 UTC.`
        : `Outside allowed operating hours (${policy.allowedHoursStart}:00-${policy.allowedHoursEnd}:00 UTC).`
      : "24/7 operating hours enabled.",
    severity: hoursOk ? "INFO" : "CRITICAL",
  });

  // 8. Max Transaction Limit
  const maxTxOk = amountUsd > 0 && amountUsd <= policy.maxTransactionUsd;
  checks.push({
    rule: "MAX_TRANSACTION_LIMIT",
    passed: maxTxOk,
    detail: maxTxOk
      ? `$${amountUsd.toFixed(2)} is within max single transaction cap ($${policy.maxTransactionUsd.toFixed(2)}).`
      : `$${amountUsd.toFixed(2)} exceeds maximum transaction cap of $${policy.maxTransactionUsd.toFixed(2)}.`,
    severity: maxTxOk ? "INFO" : "CRITICAL",
  });

  // 9. Daily & Weekly Spending Limits
  const { spentTodayUsd, spentWeekUsd } = await getWalletSpendingStats(wallet.id);
  const dailyOk = spentTodayUsd + amountUsd <= policy.dailyLimitUsd;
  const weeklyOk = spentWeekUsd + amountUsd <= policy.weeklyLimitUsd;
  checks.push({
    rule: "DAILY_SPENDING_LIMIT",
    passed: dailyOk,
    detail: dailyOk
      ? `Projected daily spend $${(spentTodayUsd + amountUsd).toFixed(2)} / $${policy.dailyLimitUsd.toFixed(2)}.`
      : `Daily spending limit exceeded ($${spentTodayUsd.toFixed(2)} spent + $${amountUsd.toFixed(2)} > $${policy.dailyLimitUsd.toFixed(2)}).`,
    severity: dailyOk ? "INFO" : "CRITICAL",
  });
  checks.push({
    rule: "WEEKLY_SPENDING_LIMIT",
    passed: weeklyOk,
    detail: weeklyOk
      ? `Projected weekly spend $${(spentWeekUsd + amountUsd).toFixed(2)} / $${policy.weeklyLimitUsd.toFixed(2)}.`
      : `Weekly spending limit exceeded ($${spentWeekUsd.toFixed(2)} spent + $${amountUsd.toFixed(2)} > $${policy.weeklyLimitUsd.toFixed(2)}).`,
    severity: weeklyOk ? "INFO" : "CRITICAL",
  });

  // 10. Available Balance Check
  const availableTokenBalance =
    tokenUpper === "USDC"
      ? Math.max(0, wallet.usdcBalance - wallet.lockedUsdc)
      : wallet.ethBalance;
  const balanceOk = Number.isFinite(numericAmount) && numericAmount <= availableTokenBalance;
  checks.push({
    rule: "AVAILABLE_BALANCE",
    passed: balanceOk,
    detail: balanceOk
      ? `Available ${tokenUpper}: ${availableTokenBalance.toFixed(tokenUpper === "ETH" ? 4 : 2)}.`
      : `Insufficient available ${tokenUpper} (${availableTokenBalance.toFixed(4)} < ${numericAmount}).`,
    severity: balanceOk ? "INFO" : "CRITICAL",
  });

  const failedChecks = checks.filter((c) => !c.passed);
  if (failedChecks.length > 0) {
    return {
      decision: "REJECTED",
      reason: failedChecks.map((f) => f.detail).join(" "),
      checks,
      amountUsd,
      policyVersion: policy.version,
    };
  }

  // 11. Human Approval Threshold Evaluation
  const qualifiesAutoApprove =
    amountUsd <= policy.autoApproveBelowUsd &&
    amountUsd <= policy.humanApprovalAboveUsd &&
    isApprovedRecipient;

  if (qualifiesAutoApprove) {
    checks.push({
      rule: "AUTO_APPROVAL_THRESHOLD",
      passed: true,
      detail: `Amount ($${amountUsd.toFixed(2)}) <= auto-approval threshold ($${policy.autoApproveBelowUsd.toFixed(2)}) for allowlisted recipient.`,
      severity: "INFO",
    });
    return {
      decision: "AUTO_APPROVED",
      reason: `Auto-approved under policy v${policy.version}: within $${policy.autoApproveBelowUsd.toFixed(2)} autonomous cap for allowlisted recipient.`,
      checks,
      amountUsd,
      policyVersion: policy.version,
    };
  }

  checks.push({
    rule: "HUMAN_APPROVAL_REQUIRED",
    passed: true,
    detail: `Amount ($${amountUsd.toFixed(2)}) requires independent human authorization (threshold: $${policy.humanApprovalAboveUsd.toFixed(2)}).`,
    severity: "WARNING",
  });

  return {
    decision: "HUMAN_APPROVAL_REQUIRED",
    reason: `Routed to Human Approval Center: amount $${amountUsd.toFixed(2)} requires independent owner authorization under policy v${policy.version}.`,
    checks,
    amountUsd,
    policyVersion: policy.version,
  };
}
