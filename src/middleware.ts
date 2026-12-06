import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { supabaseEnv } from "~/lib/supabase/env";

const LOGIN_PATH = "/admin/login";

/**
 * Runs only on /admin. Refreshes the Supabase session cookie and sends signed-out visitors to the login page.
 * Authorization (is this user an admin?) is checked again on the server for every page and action, and by RLS.
 * Public pages are not touched, so they stay static and cacheable.
 */
export async function middleware(request: NextRequest) {
  // Not configured: let the admin pages render their own "configure Supabase" message.
  if (!supabaseEnv) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getUser() validates the token with Supabase Auth (getSession() alone would trust the cookie).
  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    // Auth unreachable: don't bounce to the login page; the page's own check shows an error with a retry.
    if (error && isAuthRetryableFetchError(error)) return noStore(response);
    user = data.user;
  } catch {
    return noStore(response);
  }

  const { pathname } = request.nextUrl;
  const isLogin = pathname === LOGIN_PATH;

  if (!user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.search = "";
    url.searchParams.set("next", pathname);
    return copyCookies(response, NextResponse.redirect(url));
  }

  if (user && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return copyCookies(response, NextResponse.redirect(url));
  }

  return noStore(response);
}

function noStore(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function copyCookies(from: NextResponse, to: NextResponse) {
  for (const c of from.cookies.getAll()) to.cookies.set(c);
  to.headers.set("Cache-Control", "private, no-store");
  return to;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
