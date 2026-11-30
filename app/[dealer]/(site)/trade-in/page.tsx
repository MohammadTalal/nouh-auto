import { LeadForm } from "@/components/forms/LeadForm";
import { InfoPage } from "../_shared/InfoPage";
import { submitLeadAction } from "../lead-action";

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
