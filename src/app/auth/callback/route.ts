import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { syncSupabaseUserToApp } from "@/lib/supabase/sync";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}/login?error=missing_auth_code`);
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.redirect(`${origin}/login?error=supabase_unavailable`);
    }

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user?.email) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error?.message || "Verification failed")}`
      );
    }

    const metaSeed =
      typeof data.user.user_metadata?.seedSandbox === "boolean"
        ? data.user.user_metadata.seedSandbox
        : true;

    const synced = await syncSupabaseUserToApp({
      supabaseUserId: data.user.id,
      email: data.user.email,
      name:
        typeof data.user.user_metadata?.name === "string"
          ? data.user.user_metadata.name
          : undefined,
      seedSandbox: metaSeed,
    });

    await setSessionCookie(synced.user);

    const safeNext = next.startsWith("/") ? next : "/dashboard";
    return NextResponse.redirect(`${origin}${safeNext}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=callback_error`);
  }
}
