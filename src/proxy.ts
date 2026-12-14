import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./lib/supabase/config";
import { hostedPreview, previewAccess } from "./lib/preview-access";

export async function proxy(request: NextRequest) {
  if (hostedPreview()) {
    const status = previewAccess(request.headers.get("authorization"));
    const authRoute = /^\/admin\/(login|mfa)\/?$/.test(request.nextUrl.pathname);
    const response = status !== 200 || authRoute
      ? new NextResponse(null, { status: status === 200 ? 404 : status })
      : NextResponse.next();
    if (status === 401) response.headers.set("WWW-Authenticate", 'Basic realm="Lokal Market Preview"');
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (process.env.VERCEL !== "1" && process.env.LOKAL_ADMIN_AUTH_ENABLED !== "true") return NextResponse.next();

  const { url, key } = getSupabaseConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies, headers) {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        const nextResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) nextResponse.cookies.set(cookie);
        for (const { name, value, options } of cookies) nextResponse.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) nextResponse.headers.set(name, value);
        response = nextResponse;
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const login = path === "/admin/login";
  const mfa = path === "/admin/mfa";
  const destination = login ? null
    : error || !data?.claims.sub ? "/admin/login"
      : !mfa && data.claims.aal !== "aal2" ? "/admin/mfa" : null;

  // Let Server Actions handle POST requests and their redirects.
  if (destination && (request.method === "GET" || request.method === "HEAD")) {
    const redirect = NextResponse.redirect(new URL(destination, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/", "/admin/:path*"] };
