import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { getDealerBySlug } from "@/lib/db/dealers";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/terms">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Terms of Use | ${dealer.name}`,
    description: `The terms for using the ${dealer.name} website.`,
    path: "/terms",
  }));
}
export default async function TermsPage({
  params,
}: PageProps<"/[dealer]/terms">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  const page = dealer ? await getPage(dealer.id, "terms") : null;

  return (
    <InfoPage slug={slug} title={() => page?.title ?? "Terms of use"}>
      {() =>
        page?.contentMd ? (
          <Markdown>{page.contentMd}</Markdown>
        ) : (
          <p className="text-muted-foreground">
            This page has not been written yet.
          </p>
        )
      }
    </InfoPage>
  );
}
