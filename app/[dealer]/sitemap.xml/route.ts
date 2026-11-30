import { getDealerBySlug } from "@/lib/db/dealers";
import { listVehiclePaths } from "@/lib/db/vehicles";
import { siteNavItems } from "@/lib/inventory/links";
import { dealerOrigin } from "@/lib/seo/meta";

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// public and read-only: the pages that are switched on, plus every public car (SPEC 16)
export async function GET(
  _request: Request,
  { params }: RouteContext<"/[dealer]/sitemap.xml">,
) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  const origin = dealer && dealerOrigin(dealer);
  if (!dealer || !origin) return new Response("Not found", { status: 404 });

  const pages = [
    "/",
    ...siteNavItems(dealer).map((item) => item.href),
    "/privacy",
    "/terms",
  ];
  const cars = await listVehiclePaths(dealer.id);
  const entries = [
    ...pages.map((path) => `<url><loc>${escapeXml(origin + path)}</loc></url>`),
    ...cars.map(
      (car) =>
        `<url><loc>${escapeXml(`${origin}/inventory/${car.slug}`)}</loc><lastmod>${car.updatedAt.slice(0, 10)}</lastmod></url>`,
    ),
  ];

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
