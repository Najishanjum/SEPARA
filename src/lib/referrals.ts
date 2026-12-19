import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { computeAuditIntegrityHash } from "@/lib/crypto";
import { getFallbackState } from "@/lib/demo-store";

export const REFERRAL_REWARD_THRESHOLD = 10;

export interface ReferralEntry {
  id: string;
  referredEmailMasked: string;
  referralCode: string;
  createdAt: string;
}

export interface ReferralProfile {
  referralCode: string;
  referralCount: number;
  rewardThreshold: number;
  rewardsUnlocked: boolean;
  remainingForReward: number;
  referredBy: string | null;
  referrals: ReferralEntry[];
  unlockedPerks: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
  }>;
}

export function generateUserReferralCode(userIdOrEmail: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`separa-ref:${userIdOrEmail.toLowerCase().trim()}`)
    .digest();
  const num = (hash.readUInt32BE(0) % 900000) + 100000;
  return `SEP-${num}`;
}

export function normalizeReferralCode(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return null;
  return /^SEP-\d{6}$/.test(cleaned) ? cleaned : cleaned;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "owner@***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function buildPerks(rewardsUnlocked: boolean) {
  return [
    {
      id: "multi_agent_25",
      title: "25 Scoped Agent Wallets",
      description: "Expand beyond starter vault limits with up to 25 isolated ERC-4337 agent accounts.",
      unlocked: rewardsUnlocked,
    },
    {
      id: "priority_signer",
      title: "Priority Signer Throughput",
      description: "Dedicated low-latency policy evaluation & approval signing queue.",
      unlocked: rewardsUnlocked,
    },
    {
      id: "multichain_guard",
      title: "Multichain Policy Guard Pro",
      description: "Cross-ecosystem spending rules across Base, Ethereum, Arbitrum, Optimism, and Polygon.",
      unlocked: rewardsUnlocked,
    },
    {
      id: "hardware_quorum",
      title: "Multi-Owner Passkey Quorum",
      description: "Require multi-human WebAuthn sign-off for high-value treasury settlements.",
      unlocked: rewardsUnlocked,
    },
  ];
}

export async function ensureUserReferralCodeInDb(
  userId: string,
  email: string
): Promise<string> {
  const code = generateUserReferralCode(userId || email);
  try {
    const existing = await prisma.$queryRaw<Array<{ referralCode: string | null }>>`
      SELECT "referralCode" FROM public."User" WHERE "id" = ${userId} LIMIT 1
    `;
    if (existing[0]?.referralCode) {
      return existing[0].referralCode;
    }
    await prisma.$executeRaw`
      UPDATE public."User"
      SET "referralCode" = ${code}
      WHERE "id" = ${userId} AND ("referralCode" IS NULL OR "referralCode" = '')
    `;
  } catch {
    // Optional column not migrated yet; deterministic code remains stable
  }
  return code;
}

export async function getUserReferralProfile(
  userId: string,
  email: string
): Promise<ReferralProfile> {
  let referralCode = generateUserReferralCode(userId || email);
  let referralCount = 0;
  let referredBy: string | null = null;
  let referrals: ReferralEntry[] = [];

  try {
    referralCode = await ensureUserReferralCodeInDb(userId, email);

    try {
      const userRows = await prisma.$queryRaw<
        Array<{ referralCode: string | null; referredBy: string | null; referralCount: number | null }>
      >`
        SELECT "referralCode", "referredBy", "referralCount"
        FROM public."User"
        WHERE "id" = ${userId}
        LIMIT 1
      `;
      if (userRows[0]) {
        if (userRows[0].referralCode) referralCode = userRows[0].referralCode;
        referredBy = userRows[0].referredBy ?? null;
        referralCount = Number(userRows[0].referralCount ?? 0);
      }

      const refRows = await prisma.$queryRaw<
        Array<{ id: string; referredEmail: string; referralCode: string; createdAt: Date }>
      >`
        SELECT "id", "referredEmail", "referralCode", "createdAt"
        FROM public."Referral"
        WHERE "referrerUserId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT 50
      `;
      referrals = refRows.map((r) => ({
        id: r.id,
        referredEmailMasked: maskEmail(r.referredEmail),
        referralCode: r.referralCode,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
      }));
      if (referrals.length > referralCount) {
        referralCount = referrals.length;
      }
    } catch {
      // Fallback to AuditEvent tracking if 003_referrals.sql has not been applied yet
      const auditRefs = await prisma.auditEvent.findMany({
        where: {
          userId,
          eventType: "REFERRAL_CLAIMED",
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      referralCount = auditRefs.length;
      referrals = auditRefs.map((e) => {
        let referredEmail = "owner@separa.security";
        let code = referralCode;
        try {
          const meta = e.metadataJson ? JSON.parse(e.metadataJson) : {};
          if (typeof meta.referredEmail === "string") referredEmail = meta.referredEmail;
          if (typeof meta.referralCode === "string") code = meta.referralCode;
        } catch {
          // ignore
        }
        return {
          id: e.id,
          referredEmailMasked: maskEmail(referredEmail),
          referralCode: code,
          createdAt: e.createdAt.toISOString(),
        };
      });
    }

    const rewardsUnlocked = referralCount >= REFERRAL_REWARD_THRESHOLD;
    return {
      referralCode,
      referralCount,
      rewardThreshold: REFERRAL_REWARD_THRESHOLD,
      rewardsUnlocked,
      remainingForReward: Math.max(0, REFERRAL_REWARD_THRESHOLD - referralCount),
      referredBy,
      referrals,
      unlockedPerks: buildPerks(rewardsUnlocked),
    };
  } catch {
    const state = getFallbackState();
    const fbUser = state.users.find((u) => u.id === userId || u.email === email.toLowerCase());
    if (fbUser) {
      referralCode = fbUser.referralCode || generateUserReferralCode(fbUser.id);
      referredBy = fbUser.referredBy ?? null;
    }
    const fbRefs = state.referrals.filter((r) => r.referrerUserId === userId);
    referralCount = Math.max(fbUser?.referralCount ?? 0, fbRefs.length);
    referrals = fbRefs.map((r) => ({
      id: r.id,
      referredEmailMasked: maskEmail(r.referredEmail),
      referralCode: r.referralCode,
      createdAt: r.createdAt,
    }));
    const rewardsUnlocked = referralCount >= REFERRAL_REWARD_THRESHOLD;
    return {
      referralCode,
      referralCount,
      rewardThreshold: REFERRAL_REWARD_THRESHOLD,
      rewardsUnlocked,
      remainingForReward: Math.max(0, REFERRAL_REWARD_THRESHOLD - referralCount),
      referredBy,
      referrals,
      unlockedPerks: buildPerks(rewardsUnlocked),
    };
  }
}

export async function applyReferralAttribution(params: {
  newUserId: string;
  newUserEmail: string;
  referralCode?: string | null;
}): Promise<{ applied: boolean; referrerUserId?: string; newCount?: number; rewardsUnlocked?: boolean }> {
  const code = normalizeReferralCode(params.referralCode);
  if (!code) return { applied: false };

  const newEmail = params.newUserEmail.toLowerCase().trim();

  try {
    // 1. Resolve referrer either by stored User.referralCode or deterministic code match
    let referrer: { id: string; email: string } | null = null;
    try {
      const rows = await prisma.$queryRaw<Array<{ id: string; email: string }>>`
        SELECT "id", "email" FROM public."User" WHERE UPPER("referralCode") = ${code} LIMIT 1
      `;
      if (rows[0]) referrer = rows[0];
    } catch {
      // ignore if referralCode column doesn't exist yet
    }

    if (!referrer) {
      const allUsers = await prisma.user.findMany({
        select: { id: true, email: true },
        take: 1000,
      });
      const match = allUsers.find(
        (u) => generateUserReferralCode(u.id) === code || generateUserReferralCode(u.email) === code
      );
      if (match) referrer = match;
    }

    if (!referrer || referrer.id === params.newUserId || referrer.email.toLowerCase() === newEmail) {
      return { applied: false };
    }

    // Prevent duplicate referral credit for the same newUserId
    const existingAudit = await prisma.auditEvent.findFirst({
      where: {
        userId: referrer.id,
        eventType: "REFERRAL_CLAIMED",
        requestId: `ref_${params.newUserId}`,
      },
    });
    if (existingAudit) {
      return { applied: false };
    }

    let newCount = 1;
    try {
      const existingRefRow = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM public."Referral" WHERE "referredUserId" = ${params.newUserId} LIMIT 1
      `;
      if (existingRefRow[0]) {
        return { applied: false };
      }

      await prisma.$executeRaw`
        INSERT INTO public."Referral" ("id", "referrerUserId", "referredUserId", "referredEmail", "referralCode", "createdAt")
        VALUES (${`ref_${crypto.randomBytes(8).toString("hex")}`}, ${referrer.id}, ${params.newUserId}, ${newEmail}, ${code}, CURRENT_TIMESTAMP)
      `;
      await prisma.$executeRaw`
        UPDATE public."User"
        SET "referralCode" = COALESCE("referralCode", ${code}),
            "referralCount" = COALESCE("referralCount", 0) + 1,
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = ${referrer.id}
      `;
      await prisma.$executeRaw`
        UPDATE public."User"
        SET "referredBy" = ${code},
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = ${params.newUserId} AND ("referredBy" IS NULL OR "referredBy" = '')
      `;

      const countRows = await prisma.$queryRaw<Array<{ referralCount: number }>>`
        SELECT "referralCount" FROM public."User" WHERE "id" = ${referrer.id} LIMIT 1
      `;
      newCount = Number(countRows[0]?.referralCount ?? 1);
    } catch {
      const priorAudits = await prisma.auditEvent.count({
        where: { userId: referrer.id, eventType: "REFERRAL_CLAIMED" },
      });
      newCount = priorAudits + 1;
    }

    await prisma.auditEvent.create({
      data: {
        userId: referrer.id,
        requestId: `ref_${params.newUserId}`,
        eventType: "REFERRAL_CLAIMED",
        actorType: "SYSTEM",
        actorId: newEmail,
        summary: `Referral credited (${code}): ${maskEmail(newEmail)} joined SEPARA (${newCount}/${REFERRAL_REWARD_THRESHOLD}).`,
        metadataJson: JSON.stringify({
          referralCode: code,
          referredUserId: params.newUserId,
          referredEmail: newEmail,
          referralCount: newCount,
        }),
        integrityHash: computeAuditIntegrityHash("0xref", `${referrer.id}:${params.newUserId}:${code}`),
      },
    });

    const rewardsUnlocked = newCount >= REFERRAL_REWARD_THRESHOLD;
    if (newCount === REFERRAL_REWARD_THRESHOLD) {
      await prisma.auditEvent.create({
        data: {
          userId: referrer.id,
          eventType: "REFERRAL_REWARD_UNLOCKED",
          actorType: "SYSTEM",
          actorId: referrer.email,
          summary: `Referral Rewards Unlocked! Reached ${REFERRAL_REWARD_THRESHOLD} verified referrals using ${code}.`,
          integrityHash: computeAuditIntegrityHash("0xref_unlock", `${referrer.id}:${code}`),
        },
      });
    }

    return { applied: true, referrerUserId: referrer.id, newCount, rewardsUnlocked };
  } catch {
    // Fallback mode attribution
    const state = getFallbackState();
    const referrer = state.users.find(
      (u) =>
        (u.referralCode || generateUserReferralCode(u.id)).toUpperCase() === code ||
        generateUserReferralCode(u.email).toUpperCase() === code
    );
    const newUser = state.users.find((u) => u.id === params.newUserId);
    if (!referrer || referrer.id === params.newUserId || (newUser && newUser.referredBy)) {
      return { applied: false };
    }
    if (state.referrals.some((r) => r.referredUserId === params.newUserId)) {
      return { applied: false };
    }

    if (newUser) newUser.referredBy = code;
    referrer.referralCount = (referrer.referralCount || 0) + 1;
    state.referrals.unshift({
      id: `ref_${Date.now()}`,
      referrerUserId: referrer.id,
      referredUserId: params.newUserId,
      referredEmail: newEmail,
      referralCode: code,
      createdAt: new Date().toISOString(),
    });

    return {
      applied: true,
      referrerUserId: referrer.id,
      newCount: referrer.referralCount,
      rewardsUnlocked: referrer.referralCount >= REFERRAL_REWARD_THRESHOLD,
    };
  }
}
