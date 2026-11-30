import { getDealerBySlug } from "@/lib/db/dealers";
import { dealerOrigin } from "@/lib/seo/meta";

// public and read-only. On the free Netlify test address nothing is indexed (SPEC 23.1).
export async function GET(
  _request: Request,
  { params }: RouteContext<"/[dealer]/robots.txt">,
) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  const origin = dealer && dealerOrigin(dealer);
  const isTestAddress =
    !dealer || !origin || dealer.primaryHostname.endsWith(".netlify.app");

  const body = isTestAddress
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
