import { LocationSection } from "@/components/site/HomeSections";
import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";

export default async function AboutPage({
  params,
}: PageProps<"/[dealer]/about">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage slug={slug} title={(dealer) => `About ${dealer.name}`}>
      {async (dealer) => {
        const page = await getPage(dealer.id, "about");
        const text = page?.contentMd || dealer.aboutBlurb;
        return (
          <>
            {text ? (
              <Markdown>{text}</Markdown>
            ) : (
              <p className="text-muted-foreground">
                This page has not been written yet.
              </p>
            )}
            <div className="-mx-4">
              <LocationSection dealer={dealer} />
            </div>
          </>
        );
      }}
    </InfoPage>
  );
}
