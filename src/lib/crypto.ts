import crypto from "crypto";

export const DEMO_TOKEN_PRICES_USD: Record<string, number> = {
  USDC: 1.0,
  ETH: 3250.0,
};

function getSessionSecret(): string {
  return (
    process.env.SEPARA_SESSION_SECRET ||
    "separa-local-dev-session-secret-change-in-prod-32bytes"
  );
}

function getApprovalHmacSecret(): string {
  return (
    process.env.SEPARA_APPROVAL_HMAC_SECRET ||
    "separa-local-dev-approval-hmac-secret-change-in-prod"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  authProvider?: "FIREBASE" | "SUPABASE" | "LOCAL" | "DEMO";
  firebaseUid?: string;
  signInProvider?: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">, ttlSeconds = 60 * 60 * 24 * 7): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateApiKey(): { rawKey: string; keyPrefix: string; keyHash: string } {
  const random = crypto.randomBytes(24).toString("base64url");
  const rawKey = `spk_live_${random}`;
  const keyPrefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export interface CanonicalProposalPayload {
  requestId: string;
  amount: string;
  token: string;
  recipient: string;
  chainId: number;
  calldataHash: string;
  nonce: number;
  policyVersion: number;
  expiresAtIso: string;
}

export function computeProposalPayloadHash(payload: CanonicalProposalPayload): string {
  const canonical = JSON.stringify({
    requestId: payload.requestId,
    amount: payload.amount,
    token: payload.token.toUpperCase(),
    recipient: payload.recipient.toLowerCase(),
    chainId: payload.chainId,
    calldataHash: payload.calldataHash.toLowerCase(),
    nonce: payload.nonce,
    policyVersion: payload.policyVersion,
    expiresAtIso: payload.expiresAtIso,
  });
  return `0x${crypto.createHash("sha256").update(canonical).digest("hex")}`;
}

export function signApprovalBinding(params: {
  proposalId: string;
  userId: string;
  payloadHash: string;
  decision: "APPROVED" | "REJECTED";
  authMethod: string;
}): string {
  const message = [
    params.proposalId,
    params.userId,
    params.payloadHash,
    params.decision,
    params.authMethod,
  ].join("|");
  return `0x${crypto
    .createHmac("sha256", getApprovalHmacSecret())
    .update(message)
    .digest("hex")}`;
}

export function verifyApprovalBinding(params: {
  proposalId: string;
  userId: string;
  payloadHash: string;
  decision: "APPROVED" | "REJECTED";
  authMethod: string;
  signatureDigest: string;
}): boolean {
  const expected = signApprovalBinding({
    proposalId: params.proposalId,
    userId: params.userId,
    payloadHash: params.payloadHash,
    decision: params.decision,
    authMethod: params.authMethod,
  });
  const a = Buffer.from(expected);
  const b = Buffer.from(params.signatureDigest);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function computeCalldataHash(data: string): string {
  return `0x${crypto.createHash("sha256").update(data).digest("hex")}`;
}

export function computeDeterministicTxHash(seedInput: string): string {
  return `0x${crypto
    .createHmac("sha256", process.env.SEPARA_SIGNER_MASTER_SEED || "separa-demo-signer")
    .update(`${seedInput}:${Date.now()}:${crypto.randomBytes(8).toString("hex")}`)
    .digest("hex")}`;
}

export function computeAuditIntegrityHash(prevHash: string, eventPayload: string): string {
  return `0x${crypto
    .createHash("sha256")
    .update(`${prevHash}|${eventPayload}`)
    .digest("hex")}`;
}

export function generateDeterministicSmartAddress(seed: string): string {
  const hex = crypto.createHash("sha256").update(`separa-erc4337:${seed}`).digest("hex");
  return `0x${hex.slice(0, 40)}`;
}
