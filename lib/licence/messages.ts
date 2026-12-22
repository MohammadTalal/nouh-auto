// What staff see after choosing a licence photo. Pure, so it can be tested.
import type { LicenceField } from "./aamva";

const LABEL: Record<LicenceField, string> = {
  firstName: "first name",
  middleName: "middle name",
  lastName: "last name",
  addressLine: "address",
  city: "city",
  province: "province",
  postalCode: "postal code",
  licenceNumber: "licence number",
  licenceExpiry: "licence expiry",
};

export const LICENCE_READ = "Licence read. Please check the details below.";

export const NO_BARCODE =
  "We could not find the barcode on this photo. Lay the card flat, avoid glare, and fill the photo with the back of the card.";

export const CANNOT_OPEN =
  "This photo type cannot be opened here. Please take the photo again, or choose a JPEG or PNG.";

// "address and city", "city, province and postal code"
function list(items: string[]): string {
  return items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// some details were read, some were not on the barcode
export function partlyRead(missing: LicenceField[]): string {
  return `Licence read, but without the ${list(missing.map((key) => LABEL[key]))}. Please fill ${missing.length === 1 ? "it" : "them"} in and check the rest.`;
}

export const CAMERA_BLOCKED =
  "The camera could not be opened. Allow the camera for this site in the browser settings, or choose a photo instead.";
