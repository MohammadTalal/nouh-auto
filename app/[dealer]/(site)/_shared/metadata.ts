import type { Metadata } from "next";
import { getDealerBySlug } from "@/lib/db/dealers";
import type { DealerPublic } from "@/lib/db/models";
import { buildMetadata, type PageMeta } from "@/lib/seo/meta";

// loads the dealer and builds a page's metadata from its data
export async function siteMetadata(
  slug: string,
  build: (dealer: DealerPublic) => PageMeta | Promise<PageMeta | null> | null,
): Promise<Metadata> {
  const dealer = await getDealerBySlug(slug);
  if (!dealer) return {};
  const page = await build(dealer);
  return page ? buildMetadata(dealer, page) : {};
}
