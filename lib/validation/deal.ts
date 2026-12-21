import { z } from "zod";

// Deals (SPEC 29). A deal is a sale: Open is a draft, Delivered is a final
// contract, Cancelled is kept for the records.

export const DEAL_TYPES = ["cash", "finance", "lease"] as const;
export type DealType = (typeof DEAL_TYPES)[number];
export const DEAL_TYPE_LABEL: Record<DealType, string> = {
  cash: "Cash",
  finance: "Finance",
  lease: "Lease",
};

export const DEAL_STATUS_LABEL = {
  draft: "Open",
  final: "Delivered",
  cancelled: "Cancelled",
} as const;

const id = z.guid("Pick from the list.");
const optionalId = z.union([z.literal(""), z.guid()]);
const date = z.union([z.literal(""), z.iso.date("Enter a valid date.")]);

// One schema for the Create deal form, in the browser and on the server
export const createDealSchema = z
  .object({
    saleDate: z.iso.date("Enter the date of the deal."),
    dealType: z.enum(DEAL_TYPES),
    wholesale: z.boolean(),
    customerId: z.guid("Pick the customer."),
    coCustomerId: optionalId,
    vehicleId: z.guid("Pick the car."),
    deliveryDate: date,
    deliveryTime: z.union([
      z.literal(""),
      z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time."),
    ]),
    // members of the team; their names and registration numbers go on the contract
    managerId: optionalId,
    salesPersonId: optionalId,
  })
  .refine((deal) => deal.coCustomerId !== deal.customerId, {
    message: "The second customer must be someone else.",
    path: ["coCustomerId"],
  });
export type CreateDeal = z.infer<typeof createDealSchema>;

// the deal box on an open deal's page
export const dealPartsSchema = z.object({
  dealType: z.enum(DEAL_TYPES),
  wholesale: z.boolean(),
  coCustomerId: optionalId,
});
export type DealParts = z.infer<typeof dealPartsSchema>;

export const MAX_DEAL_NOTES = 4000;
export const dealNotesSchema = z
  .string()
  .max(MAX_DEAL_NOTES, "Notes can be up to 4,000 characters.");

export const isId = (value: unknown): value is string =>
  id.safeParse(value).success;
