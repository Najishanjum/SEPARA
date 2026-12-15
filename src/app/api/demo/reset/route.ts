import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { resetDemoEnvironment } from "@/lib/seed";

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  await resetDemoEnvironment(auth.user.id, auth.user.email);
  return NextResponse.json({ ok: true });
}
