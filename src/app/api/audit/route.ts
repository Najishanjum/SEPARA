import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const CATEGORY_MAP: Record<string, string[]> = {
  PROPOSALS: ["PROPOSAL_SUBMITTED"],
  POLICY_UPDATES: ["POLICY_UPDATED"],
  APPROVALS: ["APPROVAL_GRANTED"],
  REJECTIONS: ["APPROVAL_REJECTED"],
  EXECUTIONS: ["TX_EXECUTED", "TX_FAILED"],
  SECURITY: ["EMERGENCY_LOCK", "EMERGENCY_UNLOCK", "WALLET_REVOKED", "WALLET_PAUSED", "API_KEY_REVOKED", "AUTH_EVENT"],
};

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "ALL";
  const format = searchParams.get("format") || "json";
  const q = searchParams.get("q")?.trim().toLowerCase() || "";

  const allowedTypes = category !== "ALL" ? CATEGORY_MAP[category] : undefined;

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

  if (format === "csv") {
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
        e.createdAt.toISOString(),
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

    const csvContent = [header, ...rows].join("\n");
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="separa-audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ events: filtered });
}
