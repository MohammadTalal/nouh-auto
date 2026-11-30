import { inCity } from "@/lib/seo/meta";
import { LeadForm } from "@/components/forms/LeadForm";
import { getVehicleBySlug, listVehicleOptions } from "@/lib/db/vehicles";
import { vehicleTitle } from "@/lib/inventory/links";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";
import { submitLeadAction } from "../lead-action";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/book-a-test-drive">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Book a Test Drive | ${dealer.name}`,
    description: `Book a test drive at ${dealer.name}${inCity(dealer)}.`,
    path: "/book-a-test-drive",
  }));
}
export default async function TestDrivePage({
  params,
  searchParams,
}: PageProps<"/[dealer]/book-a-test-drive">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const wanted = typeof query.vehicle === "string" ? query.vehicle : null;

  return (
    <InfoPage
      slug={slug}
      title={() => "Book a test drive"}
      isOn={(dealer) => dealer.features.testDrive}
    >
      {async (dealer) => {
        const [options, car] = await Promise.all([
          listVehicleOptions(dealer.id),
          wanted ? getVehicleBySlug(dealer.id, wanted) : null,
        ]);
        // a link from a car page picks that car, if it can still be driven
        const chosen =
          car?.status === "available"
            ? { id: car.id, title: vehicleTitle(car) }
            : undefined;
        return (
          <div className="max-w-2xl">
            <LeadForm
              mode="test_drive"
              dealer={{ name: dealer.name }}
              vehicle={chosen}
              vehicles={options}
              action={submitLeadAction}
            />
          </div>
        );
      }}
    </InfoPage>
  );
}
