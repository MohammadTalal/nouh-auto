import { ExternalLink, Star } from "lucide-react";
import type { Review } from "@/lib/db/content";
import { cn } from "@/lib/utils";
import { ReviewText } from "./ReviewText";

const day = (date: string) =>
  new Intl.DateTimeFormat("en-CA", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

// one review card (SPEC 26.7)
export function ReviewCard({
  review,
  googleUrl,
  clamp = false,
  readMore = false,
  focusable = true,
}: {
  review: Review;
  googleUrl: string | null;
  clamp?: boolean;
  // cut to a few lines with a "Read more" button
  readMore?: boolean;
  // false for a repeated copy: it can be clicked but is never tabbed to
  focusable?: boolean;
}) {
  return (
    <div
      data-review={review.source}
      className="flex w-full flex-col gap-3 rounded-lg border bg-card p-5 text-card-foreground"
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
          <span className="truncate font-medium">{review.author}</span>
          {review.reviewDate && (
            <span className="text-sm text-muted-foreground">
              {day(review.reviewDate)}
            </span>
          )}
        </div>
      </div>
      {review.rating !== null && (
        <p
          className="flex gap-0.5"
          role="img"
          aria-label={`${review.rating} out of 5 stars`}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              aria-hidden
              className={
                star <= (review.rating ?? 0)
                  ? "size-5 fill-amber-400 text-amber-400"
                  : "size-5 text-muted-foreground/40"
              }
            />
          ))}
        </p>
      )}
      {readMore ? (
        <ReviewText text={review.body} focusable={focusable} />
      ) : (
        <blockquote
          className={cn("flex-1 whitespace-pre-line", clamp && "line-clamp-6")}
        >
          {review.body}
        </blockquote>
      )}
      {review.source === "google" ? (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <span
            translate="no"
            className="rounded-full border px-2 py-0.5 text-xs font-semibold text-foreground"
          >
            Google
          </span>
          {googleUrl && (
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={focusable ? undefined : -1}
              className="inline-flex min-h-11 items-center gap-1 underline"
            >
              See our reviews on Google
              <ExternalLink aria-hidden className="size-4" />
            </a>
          )}
        </p>
      ) : (
        review.label && (
          <p className="text-sm text-muted-foreground">{review.label}</p>
        )
      )}
    </div>
  );
}

// Published reviews, shown exactly as written. A Google review carries the
// "Google" label and a link to the dealer's Google page (SPEC 26.2).
export function ReviewList({
  reviews,
  googleUrl,
  clamp = false,
}: {
  reviews: Review[];
  googleUrl: string | null;
  // the home page shortens long reviews; the reviews page shows them whole
  clamp?: boolean;
}) {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">No reviews yet.</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review) => (
        <li key={review.id} className="flex">
          <ReviewCard review={review} googleUrl={googleUrl} clamp={clamp} />
        </li>
      ))}
    </ul>
  );
}
