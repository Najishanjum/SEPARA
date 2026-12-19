import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFallbackState } from "@/lib/demo-store";

const CATEGORY_MAP: Record<string, string[]> = {
  PROPOSALS: ["PROPOSAL_SUBMITTED"],
  POLICY_UPDATES: ["POLICY_UPDATED"],
  APPROVALS: ["APPROVAL_GRANTED"],
  REJECTIONS: ["APPROVAL_REJECTED"],
  EXECUTIONS: ["TX_EXECUTED", "TX_FAILED"],
  SECURITY: [
    "EMERGENCY_LOCK",
    "EMERGENCY_UNLOCK",
    "WALLET_REVOKED",
    "WALLET_PAUSED",
    "API_KEY_REVOKED",
    "AUTH_EVENT",
  ],
};

interface CsvAuditRow {
  createdAt: string | Date;
  eventType: string;
  actorType: string;
  actorId: string;
  requestId?: string | null;
  policyVersion?: number | null;
  policyDecision?: string | null;
  humanDecision?: string | null;
  signerResult?: string | null;
  txHash?: string | null;
  humanIntent?: string | null;
  summary: string;
  integrityHash: string;
}

function buildCsvResponse(filtered: CsvAuditRow[]) {
  const header = [
    "timestamp",
    "eventType",
    "actorType",
    "actorId",
    "requestId",
    "policyVersion",
    "policyDecision",
    "humanDecision",
    "signerResult",
    "txHash",
    "humanIntent",
    "summary",
    "integrityHash",
  ].join(",");

  const escapeCsv = (val: unknown) => {
    if (val === null || val === undefined) return "";
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = filtered.map((e) =>
    [
      typeof e.createdAt === "string" ? e.createdAt : e.createdAt.toISOString(),
      e.eventType,
      e.actorType,
      e.actorId,
      e.requestId,
      e.policyVersion,
      e.policyDecision,
      e.humanDecision,
      e.signerResult,
      e.txHash,
      e.humanIntent,
      e.summary,
      e.integrityHash,
    ]
      .map(escapeCsv)
      .join(",")
  );

  return new NextResponse([header, ...rows].join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="separa-audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "ALL";
  const format = searchParams.get("format") || "json";
  const q = searchParams.get("q")?.trim().toLowerCase() || "";
  const allowedTypes = category !== "ALL" ? CATEGORY_MAP[category] : undefined;

  try {
    const events = await prisma.auditEvent.findMany({
      where: {
        userId: auth.user.id,
        ...(allowedTypes ? { eventType: { in: allowedTypes } } : {}),
      },
      include: {
        wallet: { select: { name: true, address: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 250,
    });

    const filtered = q
      ? events.filter(
          (e) =>
            e.summary.toLowerCase().includes(q) ||
            (e.requestId?.toLowerCase().includes(q) ?? false) ||
            (e.txHash?.toLowerCase().includes(q) ?? false) ||
            e.actorId.toLowerCase().includes(q)
        )
      : events;

    if (format === "csv") return buildCsvResponse(filtered);
    return NextResponse.json({ events: filtered });
  } catch {
    const state = getFallbackState();
    const filtered = state.auditEvents.filter((e) => {
      if (e.userId !== auth.user!.id) return false;
      if (allowedTypes && !allowedTypes.includes(e.eventType)) return false;
      if (!q) return true;
      return (
        e.summary.toLowerCase().includes(q) ||
        (e.requestId?.toLowerCase().includes(q) ?? false) ||
        e.actorId.toLowerCase().includes(q)
      );
    });
    if (format === "csv") return buildCsvResponse(filtered);
    return NextResponse.json({ events: filtered });
  }
}
