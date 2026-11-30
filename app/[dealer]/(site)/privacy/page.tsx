import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { getDealerBySlug } from "@/lib/db/dealers";
import { InfoPage } from "../_shared/InfoPage";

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
