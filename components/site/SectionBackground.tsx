import type { CSSProperties } from "react";
import type { SectionSurface } from "@/lib/theme/sections";
import { cn } from "@/lib/utils";

// a home page section on its own background, with text that stays readable
export function SectionBackground({
  surface,
  children,
}: {
  surface: SectionSurface | null;
  children: React.ReactNode;
}) {
  if (!surface) return <>{children}</>;
  return (
    <div
      data-section-bg
      style={surface.vars as CSSProperties}
      className={cn(
        "bg-background text-foreground",
        surface.dark ? "dark" : "light",
      )}
    >
      {children}
    </div>
  );
}
