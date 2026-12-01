import { z } from "zod";

const text = (max: number) => z.string().trim().max(max, "This is too long.");

// one schema for the customer form, used in the browser and again on the server
export const customerSchema = z.object({
  firstName: text(80).min(1, "Enter the first name."),
  middleName: text(80),
  lastName: text(80).min(1, "Enter the last name."),
  addressLine: text(120),
  city: text(80),
  province: text(60),
  postalCode: text(12),
  phone: text(30),
  email: z.union([
    z.literal(""),
    z.email("Enter a valid email.").max(200, "This is too long."),
  ]),
  licenceNumber: text(40),
  // "2029-01-31", or empty
  licenceExpiry: z.union([z.literal(""), z.iso.date("Enter a valid date.")]),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export const EMPTY_CUSTOMER: CustomerInput = {
  firstName: "",
  middleName: "",
  lastName: "",
  addressLine: "",
  city: "",
  province: "",
  postalCode: "",
  phone: "",
  email: "",
  licenceNumber: "",
  licenceExpiry: "",
};
