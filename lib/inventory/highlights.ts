// The short "reasons to buy here" row on the home page: the automatic list,
// and where each one links to.
import type { Features, Highlight } from "@/lib/validation/dealer-settings";

type Source = {
  features: Features;
  priceDisclaimer: string;
  financingUrl: string | null;
};

// the list shown until the dealer writes their own; it follows their features
export function defaultHighlights({
  features,
  priceDisclaimer,
}: Pick<Source, "features" | "priceDisclaimer">): Highlight[] {
  const items: Array<Highlight & { show: boolean }> = [
    {
      icon: "tag",
      title: "Clear pricing",
      text: priceDisclaimer,
      link: "inventory",
      show: true,
    },
    {
      icon: "card",
      title: "Financing available",
      text: "Apply in a few minutes.",
      link: "financing",
      show: features.financing,
    },
    {
      icon: "repeat",
      title: "Trade-ins welcome",
      text: "Get a value for your car.",
      link: "tradeIn",
      show: features.tradeIn,
    },
    {
      icon: "key",
      title: "Test drives",
      text: "Book a time that suits you.",
      link: "testDrive",
      show: features.testDrive,
    },
  ];
  return items
    .filter((item) => item.show)
    .map(({ icon, title, text, link }) => ({ icon, title, text, link }));
}

// where a highlight goes, or null when it has no link or its page is switched off
export function highlightHref(
  link: Highlight["link"],
  { features, financingUrl }: Pick<Source, "features" | "financingUrl">,
): string | null {
  switch (link) {
    case "inventory":
      return "/inventory";
    case "contact":
      return "/contact";
    case "financing":
      if (!features.financing) return null;
      return financingUrl?.startsWith("https://") ? financingUrl : "/contact";
    case "tradeIn":
      return features.tradeIn ? "/trade-in" : null;
    case "testDrive":
      return features.testDrive ? "/book-a-test-drive" : null;
    case "about":
      return features.about ? "/about" : null;
    case "reviews":
      return features.reviews ? "/reviews" : null;
    default:
      return null;
  }
}
