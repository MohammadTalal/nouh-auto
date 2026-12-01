import { inCity } from "@/lib/seo/meta";
import { LocationSection } from "@/components/site/HomeSections";
import { Markdown } from "@/components/site/Markdown";
import { getPage } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/about">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `About Us | ${dealer.name}`,
    description:
      dealer.aboutBlurb ?? `Learn about ${dealer.name}${inCity(dealer)}.`,
    path: "/about",
  }));
}
export default async function AboutPage({
  params,
}: PageProps<"/[dealer]/about">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage
      slug={slug}
      title={(dealer) => `About ${dealer.name}`}
      isOn={(dealer) => dealer.features.about}
    >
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
