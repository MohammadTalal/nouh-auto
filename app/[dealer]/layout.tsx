import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { notFound } from "next/navigation";
import { BUILD_PLACEHOLDER_SLUG, getDealerBySlug } from "@/lib/db/dealers";
import {
  contrastForeground,
  type Theme,
} from "@/lib/validation/dealer-settings";

const RADIUS: Record<Theme["radius"], string> = {
  none: "0rem",
  sm: "0.3rem",
  md: "0.625rem",
  lg: "1rem",
};

// one placeholder path at build time; real dealers are rendered on demand and cached
export function generateStaticParams() {
  return [{ dealer: BUILD_PLACEHOLDER_SLUG }];
}

// the browser tab shows the dealer's name and favicon
export async function generateMetadata({
  params,
}: LayoutProps<"/[dealer]">): Promise<Metadata> {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) return {};
  return {
    title: dealer.name,
    icons: dealer.faviconUrl ? { icon: dealer.faviconUrl } : undefined,
  };
}

export default function DealerLayout({
  children,
  params,
}: LayoutProps<"/[dealer]">) {
  return (
    <Suspense fallback={null}>
      <DealerFrame params={params}>{children}</DealerFrame>
    </Suspense>
  );
}

// loads the dealer, returns 404 when missing, and sets the theme variables
async function DealerFrame({ children, params }: LayoutProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  const { theme } = dealer;
  const style = {
    "--brand": theme.brand,
    "--brand-foreground":
      theme.brandForeground ?? contrastForeground(theme.brand),
    "--radius": RADIUS[theme.radius],
  } as CSSProperties;

  return (
    <div style={style} className="flex min-h-full flex-1 flex-col">
      {children}
    </div>
  );
}
