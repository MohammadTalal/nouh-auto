import { ExternalLink, Star } from "lucide-react";
import type { GoogleReviews as Reviews } from "@/lib/google/parse";
import { cn } from "@/lib/utils";

function Stars({ rating, size = "size-5" }: { rating: number; size?: string }) {
  return (
    <span
      className="flex gap-0.5"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          className={cn(
            size,
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40",
          )}
        />
      ))}
    </span>
  );
}

// The dealer's Google reviews, shown the way Google asks (SPEC 26.3): the
// "Google Maps" attribution, each author's photo, name and profile link, and
// a link to each review on Google Maps. The text is shown as Google gives it.
export function GoogleReviews({
  data,
  clamp = false,
}: {
  data: Reviews;
  // the home page shortens long reviews; the reviews page shows them whole
  clamp?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4" data-google-reviews>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {data.rating !== null && (
          <>
            <span className="text-3xl font-semibold tabular-nums">
              {data.rating.toFixed(1)}
            </span>
            <Stars rating={data.rating} size="size-6" />
          </>
        )}
        <span className="text-muted-foreground">
          {data.count > 0 &&
            `${data.count} ${data.count === 1 ? "review" : "reviews"} on `}
          <span translate="no" className="font-medium text-foreground">
            Google Maps
          </span>
        </span>
        {data.placeUrl && (
          <a
            href={data.placeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-sm underline"
          >
            See all on Google Maps
            <ExternalLink aria-hidden className="size-4" />
          </a>
        )}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.reviews.map((review, at) => (
          <li
            key={`${review.author}-${at}`}
            className="flex flex-col gap-3 rounded-lg border bg-card p-5"
          >
            <div className="flex items-center gap-3">
              {review.photoUrl ? (
                <img
                  src={review.photoUrl}
                  alt=""
                  width={40}
                  height={40}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-10 shrink-0 rounded-full bg-muted object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-semibold"
                >
                  {review.author.charAt(0)}
                </span>
              )}
              <div className="flex min-w-0 flex-col">
                {review.authorUrl ? (
                  <a
                    href={review.authorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate font-medium hover:underline"
                  >
                    {review.author}
                  </a>
                ) : (
                  <span className="truncate font-medium">{review.author}</span>
                )}
                {review.when && (
                  <span className="text-sm text-muted-foreground">
                    {review.when}
                  </span>
                )}
              </div>
            </div>
            <Stars rating={review.rating} />
            {review.text && (
              <blockquote
                className={cn(
                  "flex-1 whitespace-pre-line",
                  clamp && "line-clamp-6",
                )}
              >
                {review.text}
              </blockquote>
            )}
            {review.url && (
              <a
                href={review.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted-foreground underline"
              >
                <span>
                  View on <span translate="no">Google Maps</span>
                </span>
                <ExternalLink aria-hidden className="size-4" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
