import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = searchParams.get("q")?.trim().toLowerCase() || "";
  const walletId = searchParams.get("walletId");

  try {
    const proposals = await prisma.paymentProposal.findMany({
      where: {
        userId: auth.user.id,
        ...(status && status !== "ALL" ? { status } : {}),
        ...(walletId && walletId !== "ALL" ? { walletId } : {}),
      },
      include: {
        wallet: true,
        agent: true,
        approval: true,
        transaction: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const filtered = search
      ? proposals.filter(
          (p) =>
            p.requestId.toLowerCase().includes(search) ||
            p.recipient.toLowerCase().includes(search) ||
            p.purpose.toLowerCase().includes(search) ||
            p.agent.name.toLowerCase().includes(search) ||
            (p.transaction?.txHash?.toLowerCase().includes(search) ?? false)
        )
      : proposals;

    return NextResponse.json({ proposals: filtered });
  } catch {
    const state = getFallbackState();
    const list = state.proposals.filter((p) => {
      if (p.userId !== auth.user!.id) return false;
      if (status && status !== "ALL" && p.status !== status) return false;
      if (walletId && walletId !== "ALL" && p.walletId !== walletId) return false;
      if (!search) return true;
      return (
        p.requestId.toLowerCase().includes(search) ||
        p.recipient.toLowerCase().includes(search) ||
        p.purpose.toLowerCase().includes(search) ||
        p.agent.name.toLowerCase().includes(search)
      );
    });
    return NextResponse.json({ proposals: list });
  }
}
