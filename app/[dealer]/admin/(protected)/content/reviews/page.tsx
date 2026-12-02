import { redirect } from "next/navigation";

// reviews have their own tab now (SPEC 26.6)
export default function AdminContentReviewsPage() {
  redirect("/admin/reviews");
}
