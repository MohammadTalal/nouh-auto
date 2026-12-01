import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { normalizeHost, shouldNoIndex } from "@/lib/tenant/host";
import { lookupHost } from "@/lib/tenant/lookup";

const DEALER_SLUG_HEADER = "x-dealer-slug";

const notFound = () => new NextResponse("Not found", { status: 404 });
const isUnder = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

// maps the hostname to a dealer and rewrites to app/[dealer]/... (SPEC 2.1)
export async function proxy(request: NextRequest) {
  const host = normalizeHost(request.headers.get("host"));
  const { pathname } = request.nextUrl;

  if (host && host === process.env.PLATFORM_HOST) {
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/platform";
      return NextResponse.redirect(url);
    }
    if (!isUnder(pathname, "/platform")) return notFound();
    const { response } = await refreshSession(request, () =>
      NextResponse.next({ request: { headers: requestHeaders(request) } }),
    );
    return response;
  }

  const found = await lookupHost(host);
  const slug = found?.slug ?? process.env.DEFAULT_DEALER_SLUG;
  if (!slug) return notFound();

  if (found && !found.isPrimary && found.primaryHostname) {
    const url = request.nextUrl.clone();
    url.hostname = found.primaryHostname;
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${slug}${pathname === "/" ? "" : pathname}`;
  // no indexing on the free test address, a preview, or any host that is not the primary (SPEC 23.1)
  const noIndex = shouldNoIndex(found);
  const rewrite = () => {
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders(request, slug) },
    });
    if (noIndex) response.headers.set("X-Robots-Tag", "noindex");
    return response;
  };

  if (!isUnder(pathname, "/admin")) return rewrite();

  const { response, signedIn } = await refreshSession(request, rewrite);
  const isAuthPage =
    isUnder(pathname, "/admin/login") ||
    isUnder(pathname, "/admin/invite") ||
    isUnder(pathname, "/admin/reset-password");
  if (!signedIn && !isAuthPage) {
    // early redirect only; the guard in lib/auth still decides access
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

// copies the request headers and sets the dealer slug; a client-sent value never survives
function requestHeaders(request: NextRequest, slug?: string) {
  const headers = new Headers(request.headers);
  headers.delete(DEALER_SLUG_HEADER);
  if (slug) headers.set(DEALER_SLUG_HEADER, slug);
  return headers;
}

// refreshes the Supabase session cookies; only called for /admin and /platform
async function refreshSession(
  request: NextRequest,
  makeResponse: () => NextResponse,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = makeResponse();
  if (!url || !key) return { response, signedIn: false };

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, cacheHeaders) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = makeResponse();
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(cacheHeaders).forEach(([name, value]) =>
          response.headers.set(name, value),
        );
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  return { response, signedIn: Boolean(data?.claims.sub) };
}

export const config = {
  // library/ holds the platform's own hero photos and videos (public/library)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|library/|vendor/).*)"],
};
