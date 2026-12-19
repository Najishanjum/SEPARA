import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFallbackState } from "@/lib/demo-store";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const wallets = await prisma.agentWallet.findMany({
      where: { userId: auth.user.id },
      include: {
        agent: true,
        policy: {
          include: {
            versions: {
              orderBy: { version: "desc" },
              take: 20,
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ wallets });
  } catch {
    return NextResponse.json({
      wallets: getFallbackState().wallets.filter((w) => w.userId === auth.user!.id),
    });
  }
}
