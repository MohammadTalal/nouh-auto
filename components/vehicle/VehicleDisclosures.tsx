import type { VehicleDetail } from "@/lib/db/models";
import { formatPrice } from "@/lib/inventory/format";
import { BRAND_LABEL, yesAnswers } from "@/lib/validation/disclosures";

// The disclosure answers marked "yes", the brand and the cost of repairs.
// Nothing is shown when there is nothing to disclose.
export function VehicleDisclosures({ vehicle }: { vehicle: VehicleDetail }) {
  const details = vehicle.disclosureDetails;
  const yes = yesAnswers(details);
  const branded = details.brand !== "none";
  const repairs = details.repairsTotalCents;
  if (!branded && yes.length === 0 && !repairs) return null;
  return (
    <section
      aria-labelledby="disclosures-heading"
      className="flex flex-col gap-2 rounded-md border p-4 text-sm"
    >
      <h2 id="disclosures-heading" className="text-base font-semibold">
        Disclosures
      </h2>
      {branded && (
        <p>
          Brand: <strong>{BRAND_LABEL[details.brand]}</strong>
        </p>
      )}
      {yes.length > 0 && (
        <ul className="flex flex-col gap-1">
          {yes.map((question) => (
            <li key={question} className="flex justify-between gap-4">
              <span>{question}</span>
              <strong>Yes</strong>
            </li>
          ))}
        </ul>
      )}
      {repairs ? (
        <p>
          Total cost of all damage and repairs:{" "}
          <strong>{formatPrice(repairs)}</strong>
        </p>
      ) : null}
    </section>
  );
}
