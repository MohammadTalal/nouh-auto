import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { getDealerBySlug } from "@/lib/db/dealers";
import { InfoPage } from "../_shared/InfoPage";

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
