import { ReviewList } from "@/components/site/ReviewList";
import { listReviews } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";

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
      {async (dealer) => <ReviewList reviews={await listReviews(dealer.id)} />}
    </InfoPage>
  );
}
