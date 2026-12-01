import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { FileText, Star } from "lucide-react";
import { ActionForm } from "@/components/admin/ActionForm";
import { ContentNav } from "@/components/admin/ContentNav";
import { AreaField, TextField } from "@/components/admin/fields";
import { RowButtons } from "@/components/admin/RowButtons";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListReviews, type AdminReview } from "@/lib/db/admin-content";
import { sessionClient } from "@/lib/supabase/session";
import {
  deleteRowAction,
  moveRowAction,
  saveReviewAction,
  setPublishedAction,
} from "../actions";

function ReviewFields({ review }: { review?: AdminReview }) {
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
          defaultValue={review?.source}
          placeholder="Google"
        />
        <TextField
          idPrefix={prefix}
          name="reviewDate"
          label="Date"
          type="date"
          defaultValue={review?.reviewDate}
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

export default async function AdminReviewsPage({
  params,
}: PageProps<"/[dealer]/admin/content/reviews">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const reviews = await adminListReviews(await sessionClient(), dealer.id);

  return (
    <main className="flex max-w-3xl flex-col gap-6 p-4">
      <PageTitle icon={FileText} section="settings">
        Content
      </PageTitle>
      <ContentNav current="reviews" />
      <p className="text-sm text-muted-foreground">
        Only add real reviews from real customers.
      </p>

      <section className="flex flex-col gap-3 rounded-lg border p-4">
        <h2 className="font-semibold">Add a review</h2>
        <ActionForm
          formKey="review"
          action={saveReviewAction.bind(null, null)}
          submitLabel="Add review"
          resetOnSuccess
        >
          <ReviewFields />
        </ActionForm>
      </section>

      {reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet." />
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((review, index) => (
            <li
              key={review.id}
              className="flex flex-col gap-3 rounded-lg border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {review.author}
                  {review.rating ? ` · ${review.rating} stars` : ""}
                  {!review.isPublished && (
                    <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Hidden
                    </span>
                  )}
                </p>
                <RowButtons
                  name={review.author}
                  isPublished={review.isPublished}
                  isFirst={index === 0}
                  isLast={index === reviews.length - 1}
                  onMove={moveRowAction.bind(null, "reviews", review.id)}
                  onPublish={setPublishedAction.bind(
                    null,
                    "reviews",
                    review.id,
                  )}
                  onDelete={deleteRowAction.bind(null, "reviews", review.id)}
                />
              </div>
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center text-sm underline">
                  Edit this review
                </summary>
                <div className="pt-3">
                  <ActionForm
                    formKey="review"
                    action={saveReviewAction.bind(null, review.id)}
                  >
                    <ReviewFields review={review} />
                  </ActionForm>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
