import { NextRequest, NextResponse } from "next/server";
import { authenticateAgentRequest, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  const { requestId } = await context.params;
  const authHeader = req.headers.get("authorization");
  let userId: string;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const agentAuth = await authenticateAgentRequest(req);
    if (agentAuth.error || !agentAuth.apiKey) return agentAuth.error!;
    userId = agentAuth.apiKey.userId;
  } else {
    const owner = await getSessionUser();
    if (!owner) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    userId = owner.id;
  }

  try {
    const proposal = await prisma.paymentProposal.findFirst({
      where: { requestId, userId },
      include: { transaction: true },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    }

    return NextResponse.json({
      requestId: proposal.requestId,
      status: proposal.status,
      decision: proposal.policyDecision,
      reason: proposal.reason,
      transactionReference: proposal.transaction?.txHash ?? null,
      expiresAt: proposal.expiresAt.toISOString(),
    });
  } catch {
    const fb = getFallbackState().proposals.find((p) => p.requestId === requestId);
    if (!fb) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    return NextResponse.json({
      requestId: fb.requestId,
      status: fb.status,
      decision: fb.policyDecision,
      reason: fb.reason,
      transactionReference: fb.transaction?.txHash ?? null,
      expiresAt: fb.expiresAt,
    });
  }
}
