import { PaymentCalculator } from "@/components/forms/PaymentCalculator";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/payment-calculator">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Payment Calculator | ${dealer.name}`,
    description: `Estimate your car payments with ${dealer.name}. Estimate only.`,
    path: "/payment-calculator",
  }));
}
export default async function PaymentCalculatorPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/payment-calculator">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const price =
    typeof query.price === "string" && /^\d{1,8}$/.test(query.price)
      ? Number(query.price)
      : 0;

  return (
    <InfoPage
      slug={slug}
      title={() => "Payment calculator"}
      isOn={(dealer) => dealer.features.calculator}
    >
      {(dealer) => (
        <PaymentCalculator
          defaults={{
            priceCents: price * 100,
            taxRateBps: dealer.taxRateBps,
            annualRateBps: dealer.defaultInterestRateBps,
            termMonths: dealer.defaultTermMonths,
          }}
        />
      )}
    </InfoPage>
  );
}
