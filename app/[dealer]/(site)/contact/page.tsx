import { LeadForm } from "@/components/forms/LeadForm";
import { HoursTable } from "@/components/site/HoursTable";
import { MapEmbed } from "@/components/site/MapEmbed";
import { buttonVariants } from "@/components/ui/button";
import { telHref } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { InfoPage } from "../_shared/InfoPage";
import { submitLeadAction } from "../lead-action";

export default async function ContactPage({
  params,
}: PageProps<"/[dealer]/contact">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage slug={slug} title={() => "Contact us"}>
      {(dealer) => {
        const address = [
          dealer.addressLine,
          [dealer.city, dealer.province].filter(Boolean).join(", "),
          dealer.postalCode,
        ].filter(Boolean);
        return (
          <div className="grid gap-10 md:grid-cols-2">
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-semibold">Send us a message</h2>
              <LeadForm
                mode="contact"
                dealer={{ name: dealer.name }}
                action={submitLeadAction}
              />
            </section>

            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-3">
                {dealer.phone && (
                  <a
                    href={telHref(dealer.phone)}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-12 px-6 text-base",
                    )}
                  >
                    Call {dealer.phone}
                  </a>
                )}
                {dealer.email && (
                  <a
                    href={`mailto:${dealer.email}`}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-12 px-6 text-base",
                    )}
                  >
                    Email us
                  </a>
                )}
              </div>
              {address.length > 0 && (
                <address className="not-italic">
                  <p className="font-semibold">{dealer.name}</p>
                  {address.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </address>
              )}
              <HoursTable dealer={dealer} />
              <MapEmbed dealer={dealer} />
            </div>
          </div>
        );
      }}
    </InfoPage>
  );
}
