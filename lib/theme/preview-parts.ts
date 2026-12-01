// Which part of the Branding preview each setting changes, so the preview can
// scroll to it and point it out.

export type PreviewPart =
  "bar" | "header" | "hero" | "cards" | "band" | "visit" | "filters" | "footer";

const PARTS: Record<string, PreviewPart> = {
  brand: "header",
  brandForeground: "header",
  autoForeground: "header",
  secondary: "footer",
  accent: "cards",
  background: "cards",
  neutral: "cards",
  font: "hero",
  headingFont: "hero",
  radius: "cards",
  heroLayout: "hero",
  heroTint: "hero",
  heroTintOpacity: "hero",
  heroTextOpacity: "hero",
  heroSearchOpacity: "hero",
  heroTextPosition: "hero",
  heroSearchPosition: "hero",
  heroPosition: "hero",
  cardStyle: "cards",
  cardLayout: "cards",
  cardRatio: "cards",
  columns: "cards",
  buttonShape: "cards",
  buttonStyle: "cards",
  headingStyle: "cards",
  spacing: "cards",
  sectionStyle: "band",
  headerStyle: "header",
  topBar: "bar",
  topBarContent: "bar",
  topBarAlign: "bar",
  topBarText: "bar",
  filterStyle: "filters",
  filterPlace: "filters",
  visitContent: "visit",
  visitMapPlace: "visit",
  visitMapSize: "visit",
  footerStyle: "footer",
  footerTone: "footer",
  footerHours: "footer",
  footerSocials: "footer",
  footerAddressBar: "footer",
};

// The preview part for the control that just changed, or null. A control with
// no name of its own (a colour swatch, an "automatic" tick box) takes the name
// of the field it sits with.
export function previewPart(target: Element): PreviewPart | null {
  let node: Element | null = target;
  for (let depth = 0; node && depth < 3; depth++, node = node.parentElement) {
    const named = node.matches("[name]")
      ? node
      : node.querySelector("[name], label[for]");
    const key = named?.getAttribute("name") ?? named?.getAttribute("for");
    if (key && PARTS[key]) return PARTS[key];
  }
  return null;
}
