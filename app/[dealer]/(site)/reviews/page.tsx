import { inCity } from "@/lib/seo/meta";
import { GoogleReviews } from "@/components/site/GoogleReviews";
import { ReviewList } from "@/components/site/ReviewList";
import { getGoogleReviews } from "@/lib/google/reviews";
import { listReviews } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/reviews">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Customer Reviews | ${dealer.name}`,
    description: `Read what customers say about ${dealer.name}${inCity(dealer)}.`,
    path: "/reviews",
  }));
}
export default async function ReviewsPage({
  params,
}: PageProps<"/[dealer]/reviews">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage
      slug={slug}
      title={() => "Customer reviews"}
      isOn={(dealer) => dealer.features.reviews}
    >
      {async (dealer) => {
        const [google, reviews] = await Promise.all([
          getGoogleReviews(dealer),
          listReviews(dealer.id),
        ]);
        // Google's reviews first, then the ones the dealer added itself
        return (
          <>
            {google && <GoogleReviews data={google} />}
            {(!google || reviews.length > 0) && (
              <ReviewList reviews={reviews} />
            )}
          </>
        );
      }}
    </InfoPage>
  );
}
