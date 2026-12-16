import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase?.auth.signOut();
    } catch {
      // ignore if Supabase session cookie is absent
    }
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
