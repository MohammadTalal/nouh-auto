import { notFound } from "next/navigation";
import {
  AboutSection,
  BodyStylesSection,
  ContactSection,
  FeaturedSection,
  HeroSection,
  LocationSection,
  ReviewsSection,
} from "@/components/site/HomeSections";
import { listReviews } from "@/lib/db/content";
import { getDealerBySlug } from "@/lib/db/dealers";
import { getFacets, listFeaturedVehicles } from "@/lib/db/vehicles";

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
    keys.includes("bodyStyles") ? getFacets(dealer.id, "available") : null,
    keys.includes("reviews") ? listReviews(dealer.id) : [],
  ]);

  return (
    <main className="flex flex-1 flex-col">
      {!keys.includes("hero") && <h1 className="sr-only">{dealer.name}</h1>}
      {keys.map((key) => {
        switch (key) {
          case "hero":
            return <HeroSection key={key} dealer={dealer} />;
          case "bodyStyles":
            return (
              <BodyStylesSection key={key} bodies={facets?.bodies ?? []} />
            );
          case "featured":
            return (
              <FeaturedSection key={key} vehicles={featured} dealer={dealer} />
            );
          case "about":
            return <AboutSection key={key} dealer={dealer} />;
          case "reviews":
            return (
              <ReviewsSection key={key} reviews={reviews} dealer={dealer} />
            );
          case "location":
            return <LocationSection key={key} dealer={dealer} />;
          case "contact":
            return <ContactSection key={key} dealer={dealer} />;
        }
      })}
    </main>
  );
}
