import { notFound } from "next/navigation";
import { SectionBackground } from "@/components/site/SectionBackground";
import { sectionSurfaces } from "@/lib/theme/sections";
import {
  AboutSection,
  BodyStylesSection,
  ContactSection,
  FeaturedSection,
  HeroSection,
  HighlightsSection,
  LocationSection,
  ReviewsSection,
} from "@/components/site/HomeSections";
import { listReviews } from "@/lib/db/content";
import { getGoogleReviews } from "@/lib/google/reviews";
import { getDealerBySlug } from "@/lib/db/dealers";
import { getFacets, listFeaturedVehicles } from "@/lib/db/vehicles";
import { autoDealerLd } from "@/lib/seo/jsonld";
import { inCity } from "@/lib/seo/meta";
import { JsonLd } from "@/components/site/JsonLd";
import { siteMetadata } from "./_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({ params }: PageProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: [
      dealer.name,
      `Used Cars${inCity(dealer)}${dealer.province ? `, ${dealer.province}` : ""}`,
    ].join(" | "),
    description:
      dealer.heroSubheadline ??
      dealer.aboutBlurb ??
      `Used cars for sale at ${dealer.name}${inCity(dealer)}.`,
    path: "/",
  }));
}
// the home page renders from home_sections: order and on/off (SPEC 12)
export default async function HomePage({ params }: PageProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  const keys = dealer.homeSections
    .filter((section) => section.enabled)
    .map((section) => section.key);
  const [featured, facets, reviews] = await Promise.all([
    keys.includes("featured") ? listFeaturedVehicles(dealer.id) : [],
    keys.includes("bodyStyles") || keys.includes("hero")
      ? getFacets(dealer.id, "available")
      : null,
    keys.includes("reviews") ? listReviews(dealer.id) : [],
  ]);
  const google =
    keys.includes("reviews") && dealer.features.reviews
      ? await getGoogleReviews(dealer)
      : null;

  const section = (key: (typeof keys)[number]) => {
    switch (key) {
      case "hero":
        return <HeroSection key={key} dealer={dealer} facets={facets} />;
      case "highlights":
        return <HighlightsSection key={key} dealer={dealer} />;
      case "bodyStyles":
        return <BodyStylesSection key={key} bodies={facets?.bodies ?? []} />;
      case "featured":
        return (
          <FeaturedSection key={key} vehicles={featured} dealer={dealer} />
        );
      case "about":
        return <AboutSection key={key} dealer={dealer} />;
      case "reviews":
        return (
          <ReviewsSection
            key={key}
            reviews={reviews}
            google={google}
            dealer={dealer}
          />
        );
      case "location":
        return <LocationSection key={key} dealer={dealer} />;
      case "contact":
        return <ContactSection key={key} dealer={dealer} />;
    }
  };

  return (
    <main className="flex flex-1 flex-col">
      <JsonLd data={autoDealerLd(dealer)} />
      {!keys.includes("hero") && <h1 className="sr-only">{dealer.name}</h1>}
      {sectionSurfaces(dealer.theme, dealer.homeSections).map(
        ({ key, surface }) => (
          <SectionBackground key={key} surface={surface}>
            {section(key)}
          </SectionBackground>
        ),
      )}
    </main>
  );
}
