const price = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});
const whole = new Intl.NumberFormat("en-CA");

// "$18,995" from integer cents (SPEC 9.3)
export function formatPrice(cents: number): string {
  return price.format(cents / 100);
}

// "tel:+14165550101" style link from a displayed phone number
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

// "123,456 km"
export function formatKm(km: number): string {
  return `${whole.format(km)} km`;
}
