import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const [pending, history] = await Promise.all([
      prisma.paymentProposal.findMany({
        where: { userId: auth.user.id, status: "PENDING_APPROVAL" },
        include: { wallet: { include: { policy: true } }, agent: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentProposal.findMany({
        where: {
          userId: auth.user.id,
          status: { in: ["EXECUTED", "REJECTED", "APPROVED", "EXPIRED", "FAILED"] },
        },
        include: { wallet: true, agent: true, approval: true, transaction: true },
        orderBy: { updatedAt: "desc" },
        take: 25,
      }),
    ]);

    return NextResponse.json({ pending, history });
  } catch {
    const state = getFallbackState();
    const mine = state.proposals.filter((p) => p.userId === auth.user!.id);
    return NextResponse.json({
      pending: mine.filter((p) => p.status === "PENDING_APPROVAL"),
      history: mine.filter((p) => p.status !== "PENDING_APPROVAL"),
    });
  }
}
