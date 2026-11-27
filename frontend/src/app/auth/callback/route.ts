import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { POST_LOGIN_PATH } from "@/config/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/utils";

/** Completes e-mail confirmation and password-recovery links (PKCE code or token hash). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"), POST_LOGIN_PATH);
  const supabase = await getServerSupabase();
  const failure = NextResponse.redirect(`${origin}/login?error=callback`);
  if (!supabase) return failure;

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  try {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${next}`);
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (!error) return NextResponse.redirect(`${origin}${next}`);
    }
  } catch {
    // fall through to the generic failure redirect
  }
  return failure;
}
