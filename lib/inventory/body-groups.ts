import type { BODY_TYPES } from "@/lib/validation/constants";

type Body = (typeof BODY_TYPES)[number];

// The groups shown in "Search by body style" on the home page. A group can hold
// more than one body type; its link filters by all of them.
export const BODY_GROUPS: ReadonlyArray<{
  label: string;
  drawing: "sedan" | "coupe" | "suv" | "minivan" | "truck";
  bodies: readonly Body[];
}> = [
  { label: "Sedan", drawing: "sedan", bodies: ["sedan"] },
  { label: "Coupe", drawing: "coupe", bodies: ["coupe"] },
  { label: "SUV", drawing: "suv", bodies: ["suv"] },
  { label: "Minivan/Van", drawing: "minivan", bodies: ["minivan", "van"] },
  { label: "Truck/Commercial", drawing: "truck", bodies: ["truck"] },
];

// the inventory link for a group
export const bodyGroupHref = (bodies: readonly Body[]) =>
  `/inventory?body=${bodies.join(",")}`;
