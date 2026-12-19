import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { getUserReferralProfile } from "@/lib/referrals";

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (auth.error || !auth.user) return auth.error!;

  try {
    const profile = await getUserReferralProfile(auth.user.id, auth.user.email);
    const origin = req.nextUrl.origin;
    return NextResponse.json({
      ...profile,
      referralLink: `${origin}/register?ref=${profile.referralCode}`,
    });
  } catch (err) {
    console.error("Referrals GET error:", err);
    return NextResponse.json({ error: "Failed to load referral telemetry." }, { status: 500 });
  }
}
