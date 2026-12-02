import { Plus, Star } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { ActionForm } from "@/components/admin/ActionForm";
import { EmptyState, PageTitle, ToneIcon } from "@/components/admin/AdminParts";
import { FeaturedOrder } from "@/components/admin/reviews/FeaturedOrder";
import { ManualReviewFields } from "@/components/admin/reviews/ReviewParts";
import { ReviewList } from "@/components/admin/reviews/ReviewList";
import { SyncNow } from "@/components/admin/reviews/SyncNow";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminGoogleStatus,
  adminListFeatured,
  adminListReviews,
} from "@/lib/db/reviews";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import {
  deleteManualReviewAction,
  saveManualReviewAction,
  setFeaturedReviewsAction,
  setReviewsPublishedAction,
  syncGoogleReviewsAction,
} from "./actions";

const filtersSchema = z.object({
  stars: z.coerce.number().int().min(1).max(5).optional().catch(undefined),
  status: z
    .enum(["published", "hidden", "removed"])
    .optional()
    .catch(undefined),
  source: z.enum(["manual", "google"]).optional().catch(undefined),
  sort: z.enum(["newest", "oldest"]).optional().catch(undefined),
});

const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

const when = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso));

// every review of the dealer, Google's and the ones added by hand (SPEC 26.6)
export default async function AdminCustomerReviewsPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/reviews">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const filters = filtersSchema.parse(query);
  const supabase = await sessionClient();
  const [rows, featured, google] = await Promise.all([
    adminListReviews(supabase, dealer.id, filters),
    adminListFeatured(supabase, dealer.id),
    adminGoogleStatus(supabase, dealer.id),
  ]);
  const filtered = Object.values(filters).some(Boolean);

  return (
    <main className="flex max-w-4xl flex-col gap-6 p-4">
      <PageTitle icon={Star} section="leads">
        Customer reviews
      </PageTitle>

      <section
        aria-label="Google"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-amber-50 p-4 dark:bg-amber-950"
      >
        <div className="flex items-center gap-3">
          <ToneIcon icon={Star} colour="amber" className="bg-background/70" />
          {google.connected ? (
            <div className="flex flex-col">
              <p className="font-semibold">
                {google.rating !== null
                  ? `${google.rating.toFixed(1)} out of 5 on Google`
                  : "Connected to Google"}
                {google.count !== null && ` · ${google.count} reviews`}
              </p>
              <p className="text-sm">
                {google.locationTitle}
                {google.syncedAt
                  ? ` · last checked ${when(google.syncedAt, dealer.timezone)}`
                  : " · not checked yet"}
              </p>
              {google.error && (
                <p role="alert" className="text-sm text-destructive">
                  The last check failed: {google.error}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col">
              <p className="font-semibold">Google is not connected</p>
              <p className="text-sm">
                Add reviews by hand below, or connect your Google Business
                Profile to bring in every Google review once a week.
              </p>
            </div>
          )}
        </div>
        {google.connected && <SyncNow sync={syncGoogleReviewsAction} />}
        {!google.connected && (
          <Link
            href="/admin/settings?tab=integrations"
            className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
          >
            Connect Google
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2 className="font-semibold">On the home page</h2>
        <FeaturedOrder
          key={featured.map((row) => row.id).join()}
          featured={featured}
          save={setFeaturedReviewsAction}
        />
      </section>

      <details className="rounded-xl border p-4">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <Plus aria-hidden className="size-4" />
          Add a review by hand
        </summary>
        <p className="mt-2 text-sm text-muted-foreground">
          Only real reviews from real customers. It shows on the site at once.
        </p>
        <div className="pt-3">
          <ActionForm
            formKey="review"
            action={saveManualReviewAction.bind(null, null)}
            submitLabel="Add review"
            resetOnSuccess
          >
            <ManualReviewFields />
          </ActionForm>
        </div>
      </details>

      <form className="flex flex-wrap gap-2" aria-label="Filter reviews">
        <select
          name="stars"
          aria-label="Stars"
          defaultValue={filters.stars ?? ""}
          className={selectClass}
        >
          <option value="">All stars</option>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars} value={stars}>
              {stars} {stars === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>
        <select
          name="status"
          aria-label="Shown on the site"
          defaultValue={filters.status ?? ""}
          className={selectClass}
        >
          <option value="">Published or not</option>
          <option value="published">Published</option>
          <option value="hidden">Not published</option>
          <option value="removed">Removed on Google</option>
        </select>
        <select
          name="source"
          aria-label="Source"
          defaultValue={filters.source ?? ""}
          className={selectClass}
        >
          <option value="">All sources</option>
          <option value="google">Google</option>
          <option value="manual">Added by hand</option>
        </select>
        <select
          name="sort"
          aria-label="Date"
          defaultValue={filters.sort ?? "newest"}
          className={selectClass}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
        >
          Apply
        </button>
        {filtered && (
          <Link
            href="/admin/reviews"
            className="flex min-h-11 items-center px-2 text-sm underline"
          >
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={Star}
          title={
            filtered ? "No reviews match these filters." : "No reviews yet."
          }
        />
      ) : (
        <ReviewList
          rows={rows}
          featuredIds={featured.map((row) => row.id)}
          actions={{
            setPublished: setReviewsPublishedAction,
            setFeatured: setFeaturedReviewsAction,
            save: saveManualReviewAction,
            remove: deleteManualReviewAction,
          }}
        />
      )}
    </main>
  );
}
