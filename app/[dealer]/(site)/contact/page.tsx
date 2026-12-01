import { inCity } from "@/lib/seo/meta";
import { LeadForm } from "@/components/forms/LeadForm";
import { HoursTable } from "@/components/site/HoursTable";
import { JsonLd } from "@/components/site/JsonLd";
import { autoDealerLd } from "@/lib/seo/jsonld";
import { MapEmbed } from "@/components/site/MapEmbed";
import { buttonVariants } from "@/components/ui/button";
import { telHref } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";
import { submitLeadAction } from "../lead-action";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/contact">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Contact Us | ${dealer.name}`,
    description: `Call, email or visit ${dealer.name}${inCity(dealer)}.`,
    path: "/contact",
  }));
}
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
            <JsonLd data={autoDealerLd(dealer)} />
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
                      "btn-plain",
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
                      "btn-plain",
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
