import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { FloatingDock } from "@/components/layout/FloatingDock";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MotionReveal } from "@/components/site/MotionReveal";
import { getDealerBySlug } from "@/lib/db/dealers";
import { siteClasses } from "@/lib/theme/layout";
import { paletteVars } from "@/lib/theme/palette";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/validation/dealer-settings";

const FONTS: Record<Theme["font"], string> = {
  sans: "", // the page default, set on <html> in globals.css
  serif: "font-serif",
  rounded: "font-rounded",
  titillium: "font-titillium",
};

// header and footer around every public page, in the dealer's chosen font
export default async function SiteLayout({
  children,
  params,
}: LayoutProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  const { theme } = dealer;
  const { vars, dark } = paletteVars(theme);

  return (
    <div
      style={vars as CSSProperties}
      className={cn(
        "relative flex flex-1 flex-col bg-background text-foreground",
        FONTS[theme.font],
        siteClasses(theme, dark),
      )}
    >
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:shadow"
      >
        Skip to content
      </a>
      <SiteHeader dealer={dealer} />
      <div id="content" className="flex flex-1 flex-col">
        {children}
      </div>
      <SiteFooter dealer={dealer} />
      {theme.floatingDock !== "hide" && (
        <FloatingDock dealer={dealer} place={theme.floatingDock} />
      )}
      {theme.motion !== "off" && <MotionReveal />}
    </div>
  );
}
