import { Star } from "lucide-react";
import { AreaField, TextField } from "@/components/admin/fields";
import type { AdminReviewRow } from "@/lib/reviews";
import { cn } from "@/lib/utils";

export function Stars({ rating }: { rating: number | null }) {
  if (rating === null) {
    return <span className="text-sm text-muted-foreground">No stars</span>;
  }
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
            "size-4",
            star <= rating
              ? "fill-amber-400 text-amber-500"
              : "text-muted-foreground/40",
          )}
        />
      ))}
    </span>
  );
}

// the reviewer's photo, or the first letter of the name
export function Avatar({ review }: { review: AdminReviewRow }) {
  return review.photoUrl ? (
    <img
      src={review.photoUrl}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="size-9 shrink-0 rounded-full bg-muted object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-semibold"
    >
      {review.author.charAt(0)}
    </span>
  );
}

// the fields of a review added by hand
export function ManualReviewFields({ review }: { review?: AdminReviewRow }) {
  const prefix = `${review?.id ?? "new"}-`;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          idPrefix={prefix}
          name="author"
          label="Reviewer's name"
          defaultValue={review?.author}
        />
        <TextField
          idPrefix={prefix}
          name="rating"
          label="Stars (1 to 5)"
          inputMode="numeric"
          defaultValue={review?.rating}
        />
        <TextField
          idPrefix={prefix}
          name="source"
          label="Where it was posted"
          defaultValue={review?.label}
          placeholder="Facebook"
        />
        <TextField
          idPrefix={prefix}
          name="reviewDate"
          label="Date"
          type="date"
          defaultValue={review?.date}
        />
      </div>
      <AreaField
        idPrefix={prefix}
        name="body"
        label="Review text"
        defaultValue={review?.body}
      />
    </>
  );
}
