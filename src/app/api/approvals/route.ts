import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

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
}
