import { NextResponse, type NextRequest } from "next/server";
import { normalizeHost } from "@/lib/tenant/host";
import { TEST_HOSTS } from "@/lib/tenant/host-check-data";

// maps the hostname to a dealer and rewrites to app/[dealer]/...
export function proxy(request: NextRequest) {
  const host = normalizeHost(request.headers.get("host"));
  const slug = TEST_HOSTS[host] ?? process.env.DEFAULT_DEALER_SLUG;
  if (!slug) return new NextResponse("Not found", { status: 404 });

  const url = request.nextUrl.clone();
  url.pathname = `/${slug}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
