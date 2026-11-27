import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_PAGES, POST_LOGIN_PATH, PROTECTED_PREFIXES } from "@/config/auth";
import { getPublicConfig } from "@/config/env";

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Refreshes the session, then enforces route protection. getUser() validates the token with
 * Supabase Auth on every request (unlike getSession(), which trusts cookie contents). */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => matches(path, p));
  const isAuthPage = AUTH_PAGES.some((p) => matches(path, p));
  const cfg = getPublicConfig();

  if (!cfg.ok) {
    // Fail closed: without configuration no session can be verified.
    if (isProtected) return NextResponse.redirect(new URL("/login?reason=config", request.url));
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(cfg.config.supabaseUrl, cfg.config.supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
      },
    },
  });

  let userId: string | null = null;
  try {
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    userId = null;
  }

  if (!userId && isProtected) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  if (userId && isAuthPage) {
    return NextResponse.redirect(new URL(POST_LOGIN_PATH, request.url));
  }
  return response;
}
