import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { defaultAboutTitle, titleParts } from "@/lib/site/about";
import { cn } from "@/lib/utils";
import type { AboutSettings } from "@/lib/validation/about";

const brandButton = cn(
  buttonVariants(),
  "btn-primary h-12 bg-brand px-6 text-base font-semibold text-brand-foreground hover:bg-brand/90",
);
const plainButton = cn(
  buttonVariants({ variant: "outline" }),
  "btn-plain h-12 bg-background px-6 text-base text-foreground",
);
const section =
  "mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-(--section-y)";

// the title's alignment beats a theme's centred headings
const TITLE_ALIGN = {
  left: "text-left!",
  center: "text-center!",
  right: "text-right!",
} as const;
const BAR_ALIGN = { left: "mr-auto", center: "mx-auto", right: "ml-auto" };
// picture column and text column on wide screens
const COLUMNS = {
  left: {
    "30": "md:grid-cols-[30%_1fr]",
    "40": "md:grid-cols-[40%_1fr]",
    "50": "md:grid-cols-2",
  },
  right: {
    "30": "md:grid-cols-[1fr_30%]",
    "40": "md:grid-cols-[1fr_40%]",
    "50": "md:grid-cols-2",
  },
} as const;
const VALIGN = {
  top: "md:items-start",
  center: "md:items-center",
  bottom: "md:items-end",
};
const FOCUS = {
  top: "object-top",
  center: "object-center",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
};
const HEIGHT = { auto: "", medium: "min-h-[28rem]", tall: "min-h-[40rem]" };

type Props = {
  settings: AboutSettings;
  // the dealer's About text
  text: string;
  // the picture's public address, when there is one
  photoUrl: string | null;
  dealerName: string;
  // the site has an About page for the default button
  aboutPage: boolean;
};

// The About section of the home page (SPEC 28). Used on the site and, with the
// same props, as the live preview in Settings.
export function AboutBlock({
  settings,
  text,
  photoUrl,
  dealerName,
  aboutPage,
}: Props) {
  const layout = photoUrl ? settings.layout : "none";
  const onPhoto = layout === "background";
  const title = settings.title || defaultAboutTitle(dealerName, layout);
  const parts = titleParts(title);
  const marked = parts.some((part) => part.mark);
  const words = title.trim().split(/\s+/);

  const heading = (
    <h2
      data-heading
      data-about-title
      className={cn(
        "text-3xl font-semibold sm:text-4xl",
        TITLE_ALIGN[settings.titleAlign],
      )}
    >
      {settings.accentLine && (
        <span
          aria-hidden
          data-about-bar
          className={cn(
            "mb-4 block h-1 w-14 rounded-full bg-site-accent",
            BAR_ALIGN[settings.titleAlign],
          )}
        />
      )}
      {marked ? (
        parts.map((part, index) =>
          part.mark ? (
            <span
              key={index}
              data-heading-mark
              className={cn(
                "font-bold",
                onPhoto
                  ? "text-brand"
                  : "text-[color:var(--heading-accent,var(--brand))]",
              )}
            >
              {part.text}
            </span>
          ) : (
            <span key={index}>{part.text}</span>
          ),
        )
      ) : words.length > 1 ? (
        // without marks a two-tone theme still colours the last word
        <>
          {words.slice(0, -1).join(" ")}{" "}
          <span data-heading-last>{words.at(-1)}</span>
        </>
      ) : (
        title
      )}
    </h2>
  );

  const href = settings.buttonHref || (aboutPage ? "/about" : "");
  const label =
    settings.buttonLabel || (onPhoto ? "Read more" : "More about us");
  const buttonClass = cn(onPhoto ? brandButton : plainButton, "self-start");
  const button =
    settings.buttonShow && href ? (
      href.startsWith("https://") ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass}
        >
          {label}
        </a>
      ) : (
        <Link prefetch={false} href={href} className={buttonClass}>
          {label}
        </Link>
      )
    ) : null;

  const body = (
    <div className="flex max-w-3xl flex-col gap-4 text-lg">
      {text.split(/\n\s*\n/).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph.trim()}
        </p>
      ))}
    </div>
  );

  const picture = (className: string) =>
    photoUrl && (
      <img
        src={photoUrl}
        alt={settings.photoAlt}
        width={1600}
        height={1000}
        loading="lazy"
        decoding="async"
        className={className}
      />
    );

  if (layout === "background") {
    return (
      <section
        data-about
        data-about-layout="background"
        className={cn(
          "relative isolate flex flex-col overflow-hidden",
          HEIGHT[settings.height],
        )}
      >
        {picture(
          cn(
            "absolute inset-0 -z-20 size-full object-cover",
            FOCUS[settings.focus],
          ),
        )}
        <div
          aria-hidden
          data-about-overlay
          className="absolute inset-0 -z-10 bg-black"
          style={{ opacity: settings.overlay / 100 }}
        />
        {/* white text on the darkened picture */}
        <div
          className={cn(
            section,
            "dark flex-1 justify-center text-white [--foreground:white]",
          )}
        >
          {heading}
          {body}
          {button}
        </div>
      </section>
    );
  }

  if (layout === "left" || layout === "right") {
    return (
      <section
        data-band
        data-about
        data-about-layout={layout}
        className="border-y bg-muted/50 dark:bg-card"
      >
        <div
          className={cn(
            section,
            "md:grid md:gap-10",
            COLUMNS[layout][settings.photoWidth],
            VALIGN[settings.align],
          )}
        >
          {/* on a phone the picture is on top, the text under it */}
          {picture(
            cn(
              "h-auto w-full object-cover",
              settings.corners === "rounded" && "rounded-2xl",
              layout === "right" && "md:order-last",
            ),
          )}
          <div className="flex min-w-0 flex-col gap-6">
            {heading}
            {body}
            {button}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      data-band
      data-about
      data-about-layout="none"
      className="border-y bg-muted/50 dark:bg-card"
    >
      <div className={section}>
        {heading}
        {body}
        {button}
      </div>
    </section>
  );
}
