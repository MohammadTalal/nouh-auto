import { LeadForm } from "@/components/forms/LeadForm";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";
import { submitLeadAction } from "../lead-action";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/trade-in">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Value Your Trade-In | ${dealer.name}`,
    description: `Tell ${dealer.name} about your car and get a trade-in value.`,
    path: "/trade-in",
  }));
}
export default async function TradeInPage({
  params,
}: PageProps<"/[dealer]/trade-in">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage
      slug={slug}
      title={() => "Value your trade-in"}
      isOn={(dealer) => dealer.features.tradeIn}
    >
      {(dealer) => (
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="text-muted-foreground">
            Tell us about your car and we will get back to you with a value.
          </p>
          <LeadForm
            mode="trade_in"
            dealer={{ name: dealer.name }}
            action={submitLeadAction}
          />
        </div>
      )}
    </InfoPage>
  );
}
