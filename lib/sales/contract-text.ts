// The fixed paragraphs of the sales contract (SPEC 24.9). These defaults are
// the platform's starting wording; each dealer can change them in Settings.
import { z } from "zod";

export const CONTRACT_BLOCKS = [
  {
    key: "financingQuestion",
    page: 1,
    label: "Financing disclosure question",
    rows: 3,
  },
  { key: "consent", page: 1, label: "Consent paragraph", rows: 5 },
  { key: "asIs", page: 1, label: '"As is" paragraph', rows: 5 },
  { key: "salesFinal", page: 1, label: '"Sales final" paragraph', rows: 4 },
  { key: "signatureNotice", page: 1, label: "Signature notice", rows: 3 },
  {
    key: "important",
    page: 2,
    label: "Important information (the first line is the heading)",
    rows: 8,
  },
  { key: "additionalRights", page: 2, label: "Additional rights", rows: 3 },
  {
    key: "safety",
    page: 2,
    label: "Safety standards certificate (the first line is the heading)",
    rows: 4,
  },
  {
    key: "terms",
    page: 2,
    label: "Terms and conditions (the first line is the heading)",
    rows: 24,
  },
  {
    key: "arbitration",
    page: 2,
    label: "Arbitration plan (the first line is the heading)",
    rows: 5,
  },
  {
    key: "noArbitration",
    page: 2,
    label: "Arbitration plan not available (the first line is the heading)",
    rows: 8,
  },
] as const;

export type ContractTextKey = (typeof CONTRACT_BLOCKS)[number]["key"];
export type ContractText = Record<ContractTextKey, string>;

export const MAX_BLOCK_LENGTH = 6000;

export const DEFAULT_CONTRACT_TEXT: ContractText = {
  financingQuestion:
    "CUSTOMER HAS RECEIVED THE FINANCING DISCLOSURE STATEMENT FROM THE LENDING INSTITUTION. WILL THE DEALER OR SALESPERSON RECEIVE ANY INCENTIVE FOR THE FINANCING OF THIS VEHICLE?",
  consent:
    "THE PURCHASER HEREBY CONSENTS TO THE COLLECTION, USE AND DISCLOSURE OF THE PURCHASER’S PERSONAL INFORMATION BY THE SELLER AND OTHER PERSONS FOR ALL PURPOSES CONSISTENT WITH THE TRANSACTION DESCRIBED IN THIS CONTRACT, AND FOR PROVIDING INFORMATION ABOUT OTHER PRODUCTS AND SERVICES OF THE SELLER AND SUCH OTHER PERSONS. THE PURCHASER MAY WITHDRAW CONSENT OR OBTAIN INFORMATION ABOUT THE SELLER’S PRIVACY POLICY BY CONTACTING THE SELLER.",
  asIs: 'THE MOTOR VEHICLE SOLD UNDER THIS CONTRACT IS BEING SOLD "AS IS" AND IS NOT REPRESENTED AS BEING IN ROAD WORTHY CONDITION, MECHANICALLY SOUND OR MAINTAINED AT ANY GUARANTEED LEVEL OF QUALITY. THE VEHICLE MAY NOT BE FIT FOR USE AS A MEANS OF TRANSPORTATION AND MAY REQUIRE SUBSTANTIAL REPAIRS AT THE PURCHASER’S EXPENSE. IT MAY NOT BE POSSIBLE TO REGISTER THE VEHICLE TO BE DRIVEN IN ITS CURRENT CONDITION.',
  salesFinal:
    "SALES FINAL Please review the entire contract, including all attached statements, before signing. This contract is final and binding once you have signed it, unless the motor vehicle dealer has failed to comply with certain legal obligations.",
  signatureNotice:
    "YOUR SIGNATURE BELOW INDICATES THAT YOU HAVE READ, UNDERSTAND AND AGREE WITH THE TERMS OF THE CONTRACT, INCLUDING THOSE ON THE REVERSE AND ON THE ATTACHED PAGES.",
  important: `IMPORTANT INFORMATION RESPECTING MOTOR VEHICLE SALES
In case of any concerns with this sale, you should first contact your motor vehicle dealer. If concerns persist, you may contact the Ontario Motor Vehicle Industry Council as the administrative authority designated for administering the Motor Vehicle Dealers Act, 2002.

You may be eligible for compensation from the Motor Vehicle Dealers Compensation Fund, if you suffer a financial loss from this trade and if your dealer is unable or unwilling to make good on the loss.`,
  additionalRights:
    "You may have additional rights at law. Contact the Ontario Motor Vehicle Industry Council, 65 Overlea Boulevard, Suite 300, Toronto, ON M4H 1P1. Call: 416-226-4500 or 1-800-943-6002 or go to www.omvic.on.ca",
  safety: `SAFETY STANDARDS CERTIFICATE
A safety standards certificate is only an indication that the motor vehicle met certain basic standards of vehicle safety on the date of inspection.`,
  terms: `TERMS AND CONDITIONS
1. TRADE-IN VEHICLE: Any vehicle you trade-in shall be equipped and in the same condition, other than reasonable wear and tear, at the time of delivery to the dealer, as it was at the date of this agreement. You agree to be responsible for any repairs or maintenance needed to maintain this condition until the delivery date. If the trade-in vehicle has been damaged between the date of this agreement and the delivery date, or is in need of repair, the dealer may cancel this agreement and deduct any damages from the deposit or, if you agree, may reduce the amount of the trade-in allowance to compensate for the repairs needed. You also agree that you will be liable to compensate the dealer for any loss suffered because of any misrepresentation about the declared distance travelled, the declared prior use, or the condition of the vehicle traded-in.

2. TAXES AND FINANCING: You agree to pay the dealer an amount equal to any increase in taxes payable relating to the purchase of the vehicle, between the date of this agreement and delivery of the vehicle to you. Should the amount of tax payable be reduced, the dealer agrees to deduct this amount from the total amount owed by you. You agree that you will be responsible for any damages suffered by the dealer if a financing contract cannot be arranged because of any default or misrepresentation by you.

3. LEGAL OWNERSHIP AND PURCHASER’S OBLIGATIONS: Legal ownership of the vehicle shall not pass to you until the entire purchase price has been paid in full. You agree that until that time, you shall:
(a) maintain insurance on the vehicle with the dealer as the named beneficiary in the event of a loss;
(b) not sell or transfer the vehicle to anyone else;
(c) not allow any lien or other interest to be taken in or against the vehicle;
(d) not allow the vehicle to be used in the commission of any illegal act; and
(e) reimburse the dealer for any costs the dealer may incur due to your failure to comply with any of (a), (b), (c) or (d) above.

4. ACCEPTANCE BY PURCHASER: If you refuse to take delivery of the vehicle when it is made available to you, or on the delivery date specified in this agreement, the dealer shall notify you, by registered mail, sent to your last address known to the dealer, that the vehicle is available for delivery. If you fail to take delivery of the vehicle within seven (7) days of signed receipt of this notice, or if the notice is returned to the dealer unclaimed, the dealer may resell the vehicle with no further notice to you.

When the dealer resells the vehicle, you agree to pay the dealer for all losses the dealer incurs. Any deposit or vehicle traded-in may be kept by the dealer to apply against any loss suffered by the dealer. If the loss is greater than the total of the amount paid as a deposit and the value of the trade-in, you agree to pay the difference to the dealer.

The dealer agrees to provide you with a detailed accounting of the resale and a list of expenses incurred. The dealer shall maintain the right to use any legal means available to collect any sum owing by you under this agreement.`,
  arbitration: `CANADIAN MOTOR VEHICLE ARBITRATION PLAN
The Canadian Motor Vehicle Arbitration Plan may be available to resolve disputes concerning alleged manufacturer’s defects or implementation of the manufacturer’s new motor vehicle warranty. Only vehicles less than 5 years old that have been driven less than 160,000 Km qualify.`,
  noArbitration: `CANADIAN MOTOR VEHICLE ARBITRATION PLAN NOT AVAILABLE
The manufacturer of this vehicle is not a participant in the Canadian Motor Vehicle Arbitration Plan. Therefore, the program under that Plan is not available to resolve disputes concerning alleged manufacturer’s defects or implementation of the manufacturer’s new motor vehicle warranty.

Currently, BMW, Mitsubishi, Suzuki and most exotic foreign sports car manufacturers, do not participate in CAMVAP. Further information can be found at www.camvap.ca`,
};

const KEYS = CONTRACT_BLOCKS.map((block) => block.key);

const block = z
  .string()
  .trim()
  .min(1, "A paragraph cannot be empty. Use Back to the default instead.")
  .max(MAX_BLOCK_LENGTH, "A paragraph is too long.");

// one schema for the Contract tab: every block, as text
export const contractTextSchema = z.object(
  Object.fromEntries(KEYS.map((key) => [key, block])) as Record<
    ContractTextKey,
    typeof block
  >,
);

const sameText = (a: string, b: string) =>
  a.replace(/\r\n/g, "\n").trim() === b.replace(/\r\n/g, "\n").trim();

// what to store: only the blocks the dealer changed; null when none
export function changedBlocks(
  text: ContractText,
): Partial<ContractText> | null {
  const changed = KEYS.filter(
    (key) => !sameText(text[key], DEFAULT_CONTRACT_TEXT[key]),
  );
  if (changed.length === 0) return null;
  return Object.fromEntries(
    changed.map((key) => [key, text[key].replace(/\r\n/g, "\n")]),
  );
}

// the dealer's wording: their stored blocks over the defaults
export function resolveContractText(stored: unknown): ContractText {
  const saved =
    stored && typeof stored === "object" && !Array.isArray(stored)
      ? (stored as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    KEYS.map((key) => {
      const value = saved[key];
      const usable =
        typeof value === "string" &&
        value.trim() !== "" &&
        value.length <= MAX_BLOCK_LENGTH;
      return [key, usable ? value : DEFAULT_CONTRACT_TEXT[key]];
    }),
  ) as ContractText;
}

// a block whose first line is its heading
export function headed(text: string): { heading: string; body: string } {
  const [heading, ...rest] = text.split("\n");
  return { heading: heading.trim(), body: rest.join("\n").trim() };
}
