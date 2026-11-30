import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { getDealerBySlug } from "@/lib/db/dealers";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/privacy">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Privacy Policy | ${dealer.name}`,
    description: `How ${dealer.name} handles your personal information.`,
    path: "/privacy",
  }));
}
export default async function PrivacyPage({
  params,
}: PageProps<"/[dealer]/privacy">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  const page = dealer ? await getPage(dealer.id, "privacy") : null;

  return (
    <InfoPage slug={slug} title={() => page?.title ?? "Privacy policy"}>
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
