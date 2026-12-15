import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { resetDemoEnvironment } from "@/lib/seed";
import { resetFallbackState } from "@/lib/demo-store";

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    await resetDemoEnvironment(auth.user.id, auth.user.email);
  } catch {
    resetFallbackState();
  }
  return NextResponse.json({ ok: true });
}
