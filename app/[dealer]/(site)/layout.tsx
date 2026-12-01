import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDealerBySlug } from "@/lib/db/dealers";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/validation/dealer-settings";

const FONTS: Record<Theme["font"], string> = {
  sans: "", // the page default, set on <html> in globals.css
  serif: "font-serif",
  rounded: "font-rounded",
};

// header and footer around every public page, in the dealer's chosen font
export default async function SiteLayout({
  children,
  params,
}: LayoutProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  return (
    <div
      className={cn(
        "flex flex-1 flex-col bg-background text-foreground",
        FONTS[dealer.theme.font],
        dealer.theme.style === "dark" && "dark style-dark",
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
    </div>
  );
}
