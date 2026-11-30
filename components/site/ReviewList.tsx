import { Star } from "lucide-react";
import type { Review } from "@/lib/db/content";

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">No reviews yet.</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review) => (
        <li
          key={review.id}
          className="flex flex-col gap-3 rounded-lg border bg-card p-5"
        >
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
          <blockquote className="flex-1 whitespace-pre-line">
            {review.body}
          </blockquote>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{review.author}</span>
            {review.source ? ` · ${review.source}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
