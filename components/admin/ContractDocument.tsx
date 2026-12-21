import "./contract.css";
import { contractDate } from "@/lib/dates";
import { FREQUENCY_LABEL } from "@/lib/finance/deal";
import { contractMoney, parseMoney } from "@/lib/finance/sale";
import type { ContractData, ContractPurchaser } from "@/lib/sales/contract";
import { headed } from "@/lib/sales/contract-text";

type CellProps = { label: string; value?: string; height?: string };

// one labelled box of the contract
function Cell({ label, value = "", height }: CellProps) {
  return (
    <div className="contract-cell" style={height ? { height } : undefined}>
      <span className="contract-label">{label}</span>
      <span className="contract-value">{value}</span>
    </div>
  );
}

function Row({
  columns,
  children,
}: {
  columns: string;
  children: React.ReactNode;
}) {
  return (
    <div className="contract-row" style={{ gridTemplateColumns: columns }}>
      {children}
    </div>
  );
}

// one buyer in half the width: three rows, like the full-width block
function BuyerRows({
  who,
  buyer,
  fax,
}: {
  who: string;
  buyer: ContractPurchaser;
  fax?: string;
}) {
  return (
    <div>
      <Row columns="1fr 0.6fr 0.45fr">
        <Cell label={`${who} full name`} value={buyer.name} />
        <Cell label="Driver's licence no." value={buyer.licenceNumber} />
        <Cell label="Expiry date." value={contractDate(buyer.licenceExpiry)} />
      </Row>
      <Row columns="1fr 0.6fr">
        <Cell label={`${who} address`} value={buyer.addressLine} />
        <Cell
          label="City, province, postal code"
          value={[buyer.city, buyer.province, buyer.postalCode]
            .filter(Boolean)
            .join(", ")}
        />
      </Row>
      <Row columns={fax === undefined ? "0.6fr 1fr" : "0.6fr 0.5fr 1fr"}>
        <Cell label="Phone no." value={buyer.phone} />
        {fax !== undefined && <Cell label="Fax no." value={fax} />}
        <Cell label="E-mail address" value={buyer.email} />
      </Row>
    </div>
  );
}

const Tick = ({ on }: { on: boolean }) => (
  <span className="contract-tick" aria-label={on ? "ticked" : "not ticked"}>
    {on ? "X" : ""}
  </span>
);

// a typed amount: blank when nothing was typed
const typed = (text: string) => {
  const cents = parseMoney(text);
  return text.trim() === "" || cents === null ? "" : contractMoney(cents);
};

function Paragraphs({ text }: { text: string }) {
  return text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraph, index) => {
      // "1. TRADE-IN VEHICLE:" at the start of a term prints bold
      const lead = /^(\d+\.\s[^:\n]{1,80}:)([\s\S]*)$/.exec(paragraph);
      return (
        <p key={index}>
          {lead ? (
            <>
              <strong>{lead[1]}</strong>
              {lead[2]}
            </>
          ) : (
            paragraph
          )}
        </p>
      );
    });
}

// The print-ready contract: two Letter pages. Signatures, initials and the
// co-signer's name are left blank for a pen (SPEC 24.8).
export function ContractDocument({
  contract,
  draft,
}: {
  contract: ContractData;
  draft: boolean;
}) {
  const { dealer, purchaser, coPurchaser, vehicle, details, totals, text } =
    contract;
  const unit = (value: "km" | "mi") => (
    <>
      <Tick on={value === "mi"} /> Miles &nbsp;&nbsp;
      <Tick on={value === "km"} /> Kms.
    </>
  );
  const yesNo = (yes: boolean) => (
    <>
      <Tick on={yes} />
      <span className="contract-small">Yes</span> &nbsp;
      <Tick on={!yes} />
      <span className="contract-small">No</span>
    </>
  );
  const price: Array<[string, string, boolean?]> = [
    ["Selling price", typed(details.sellingPrice)],
    ["Extended warranty", typed(details.extendedWarranty)],
    ...details.extraLines.map((line): [string, string] => [
      line.label,
      typed(line.amount),
    ]),
    ["Sub-total", contractMoney(totals.subTotal1Cents), true],
    ["Less : trade-in allowance", typed(details.tradeInAllowance)],
    ["Net difference", contractMoney(totals.netDifferenceCents)],
    ["Tax on net difference", contractMoney(totals.taxCents)],
    ["Licence fee", typed(details.licenceFee)],
    ["Gasoline", typed(details.gasoline)],
    ["Payout lien on trade-in", typed(details.payoutLien)],
    ["Sub-total", contractMoney(totals.subTotal2Cents), true],
    ["Deposit:", typed(details.deposit)],
    ["Insurance", typed(details.insurance)],
    [
      "Tax on insurance",
      totals.insuranceTaxCents > 0
        ? contractMoney(totals.insuranceTaxCents)
        : "",
    ],
    ["Lien registration fee", typed(details.lienRegistrationFee)],
    // both are typed by staff; empty prints a blank line
    ["Net amount to be financed", typed(details.netAmountFinanced)],
    ["Cost of borrowing %", details.costOfBorrowing],
    ["Total balance due", contractMoney(totals.totalBalanceDueCents), true],
  ];
  const important = headed(text.important);
  const safety = headed(text.safety);
  const terms = headed(text.terms);
  const arbitration = headed(text.arbitration);
  const noArbitration = headed(text.noArbitration);
  const mark = draft && (
    <div className="contract-draft" aria-hidden>
      DRAFT
    </div>
  );

  return (
    <div className="contract">
      <section className="contract-page" aria-label="Contract, page 1">
        {mark}
        <div className="contract-head">
          <div className="contract-dealer">
            {dealer.logoUrl && (
              <img
                src={dealer.logoUrl}
                alt={`${dealer.name} logo`}
                width={144}
                height={77}
              />
            )}
            <div>
              <strong>{dealer.name}</strong>
              {dealer.addressLine && <div>{dealer.addressLine},</div>}
              <div>
                {[dealer.city, dealer.province].filter(Boolean).join(", ")}
              </div>
              <div>{dealer.postalCode}</div>
              {dealer.phone && <div>Tel: {dealer.phone}</div>}
              {dealer.fax && <div>Fax: {dealer.fax}</div>}
              {dealer.taxId && (
                <div>
                  <b>Tax Id: {dealer.taxId}</b>
                </div>
              )}
            </div>
          </div>
          <div className="contract-title">
            <h1>USED VEHICLE SALES CONTRACT</h1>
            <dl>
              <div>
                <dt>Dealer #:</dt>
                <dd>{dealer.registrationNumber}</dd>
              </div>
              <div>
                <dt>HST #:</dt>
                <dd>{dealer.taxId}</dd>
              </div>
              <div>
                <dt>Date:</dt>
                <dd>{contractDate(details.saleDate)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="contract-box">
          {coPurchaser ? (
            // two buyers side by side, so page 1 keeps its height
            <div
              className="contract-row"
              style={{ gridTemplateColumns: "1fr 1fr" }}
            >
              <BuyerRows
                who="Purchaser’s"
                buyer={purchaser}
                fax={details.purchaserFax}
              />
              <BuyerRows who="Co-purchaser’s" buyer={coPurchaser} />
            </div>
          ) : (
            <>
              <Row columns="1fr 0.5fr 0.5fr">
                <Cell label="Purchaser’s full name" value={purchaser.name} />
                <Cell
                  label="Driver's licence no."
                  value={purchaser.licenceNumber}
                />
                <Cell
                  label="Expiry date."
                  value={contractDate(purchaser.licenceExpiry)}
                />
              </Row>
              <Row columns="1fr 0.5fr 0.25fr 0.25fr">
                <Cell
                  label="Purchaser’s address"
                  value={purchaser.addressLine}
                />
                <Cell label="City" value={purchaser.city} />
                <Cell label="Province" value={purchaser.province} />
                <Cell label="Postal code" value={purchaser.postalCode} />
              </Row>
              <Row columns="0.5fr 0.5fr 1fr">
                <Cell label="Phone no." value={purchaser.phone} />
                <Cell label="Fax no." value={details.purchaserFax} />
                <Cell label="E-mail address" value={purchaser.email} />
              </Row>
            </>
          )}
          <Row columns="0.5fr 0.25fr 0.25fr 0.5fr 0.5fr">
            <Cell label="Insurance company" value={details.insuranceCompany} />
            <Cell label="Policy no." value={details.insurancePolicy} />
            <Cell
              label="Expiry"
              value={contractDate(details.insuranceExpiry)}
            />
            <Cell label="Agent" value={details.insuranceAgent} />
            <Cell label="Agent phone no." value={details.insuranceAgentPhone} />
          </Row>
        </div>

        <div className="contract-columns">
          <div className="contract-box">
            <div className="contract-bar">Description of vehicle</div>
            <Row columns="0.6fr 1fr 1.4fr 1fr">
              <Cell label="Year" value={vehicle.year} />
              <Cell label="Make" value={vehicle.make} />
              <Cell label="Model" value={vehicle.model} />
              <Cell label="Trim level" value={vehicle.trim} />
            </Row>
            <Row columns="1fr 0.8fr 2.2fr">
              <Cell label="Colour" value={vehicle.colour} />
              <Cell label="Stock #" value={vehicle.stockNumber} />
              <Cell label="VIN #" value={vehicle.vin} />
            </Row>
            <div className="contract-cell" style={{ height: "0.74in" }}>
              <div
                className="contract-row"
                style={{ gridTemplateColumns: "1.25in 1fr", gap: "4pt" }}
              >
                <div>
                  <span className="contract-small">Distance travelled</span>
                  <span className="contract-value">{details.odometer}</span>
                  {unit(details.odometerUnit)}
                </div>
                <div className="contract-small">
                  <p style={{ margin: "0 0 3pt" }}>
                    <Tick on={details.odometerHigher} /> The total distance the
                    vehicle has been driven is believed to be higher
                  </p>
                  <p style={{ margin: 0 }}>
                    <Tick on={details.odometerUnknown} /> The total distance the
                    vehicle has been driven is unknown and may be substantially
                    higher than the reading shown on the odometer
                  </p>
                </div>
              </div>
            </div>
            <div className="contract-cell" style={{ height: "0.36in" }}>
              <div
                className="contract-row"
                style={{ gridTemplateColumns: "1.25in 1fr", gap: "4pt" }}
              >
                <div>
                  <span className="contract-small">Delivery date</span>
                  <span className="contract-value">
                    {contractDate(details.deliveryDate)}
                  </span>
                </div>
                <div className="contract-small">
                  The total distance the vehicle has been driven is believed to
                  be higher &nbsp; {yesNo(details.odometerHigherYes)}
                </div>
              </div>
            </div>

            <div className="contract-bar">Description of traded-in</div>
            <Row columns="1fr 1fr 1fr">
              <Cell label="Year" value={details.tradeYear} />
              <Cell label="Make" value={details.tradeMake} />
              <Cell label="Model" value={details.tradeModel} />
            </Row>
            <Row columns="1fr 1fr 1fr">
              <Cell label="Trim" value={details.tradeTrim} />
              <Cell label="Colour" value={details.tradeColour} />
              <Cell label="VIN #" value={details.tradeVin} />
            </Row>
            <div className="contract-cell" style={{ height: "0.4in" }}>
              <span className="contract-small">Distance travelled</span>{" "}
              <span style={{ fontSize: "8pt" }}>{details.tradeDistance}</span>
              <div>{unit(details.tradeUnit)}</div>
            </div>
            <Row columns="1fr 1fr">
              <Cell label="Owing to" value={details.tradeOwingTo} />
              <Cell
                label="Estimated amount of lien"
                value={typed(details.tradeLien)}
              />
            </Row>

            <div className="contract-bar">Warranty</div>
            <Row columns="1fr 1fr">
              <Cell label="Company" value={details.warrantyCompany} />
              <Cell label="Period" value={details.warrantyPeriod} />
            </Row>
            <Cell
              label="Extended warranty description"
              value={details.warrantyExtended}
              height="0.42in"
            />
            <Cell
              label="Dealer warranty description"
              value={details.warrantyDealer}
              height="0.42in"
            />

            <div className="contract-bar">Financing</div>
            <Row columns="1fr 1fr 1fr">
              <Cell
                label={`${FREQUENCY_LABEL[details.financeFrequency]} payments`}
                value={typed(details.monthlyPayments)}
              />
              <Cell
                label="Interest rate"
                value={
                  details.interestRate
                    ? `${details.interestRate} %${details.rateType === "variable" ? " variable" : ""}`
                    : ""
                }
              />
              <Cell
                label="Payment start date"
                value={contractDate(details.paymentStartDate)}
              />
            </Row>
            <Row columns="1fr 1fr 1fr">
              <Cell label="Total payment" value={typed(details.totalPayment)} />
              <Cell label="Payments term" value={details.paymentsTerm} />
              <Cell label="Lending institution" value={details.lender} />
            </Row>
            <div className="contract-cell" style={{ height: "0.78in" }}>
              <div className="contract-small">
                {text.financingQuestion} &nbsp; {yesNo(details.incentive)}
              </div>
              <div
                className="contract-line"
                style={{ margin: "0.24in 0.1in 0" }}
              >
                Purchaser&apos;s Initials
              </div>
            </div>

            <div className="contract-bar">Comments</div>
            <div
              className="contract-cell"
              style={{ height: "0.62in", whiteSpace: "pre-line" }}
            >
              {details.comments}
            </div>
            <Row columns="1fr 1fr">
              <Cell label="Sales person name" value={details.salesPersonName} />
              <Cell label="Reg no." value={details.salesPersonReg} />
            </Row>
            <Row columns="1fr 1fr">
              <Cell label="Sales person signature" height="0.36in" />
              <Cell label="" height="0.36in" />
            </Row>
            <Row columns="1fr 1fr">
              <Cell label="Manager's name" value={details.managerName} />
              <Cell label="Reg no." value={details.managerReg} />
            </Row>
            <Row columns="1fr 1fr">
              <Cell label="Manager's signature" height="0.36in" />
              <Cell label="" height="0.36in" />
            </Row>
          </div>

          <div>
            <div className="contract-box">
              <div className="contract-bar">Purchase price calculation</div>
              <div className="contract-price">
                {price.map(([label, amount, strong], index) => (
                  <Line
                    key={index}
                    label={label}
                    amount={amount}
                    strong={strong === true}
                  />
                ))}
              </div>
            </div>
            <p className="contract-legal">{text.consent}</p>
            <p className="contract-as-is">
              VEHICLE SOLD &quot;AS IS&quot;: &nbsp;
              <Tick on={details.asIs} />
              <span>YES</span> <Tick on={!details.asIs} />
              <span>NO</span>
            </p>
            <p className="contract-legal">{text.asIs}</p>
            <div className="contract-initials contract-legal">
              <span>INITIAL IF MOTOR VEHICLE SOLD ON AN &quot;AS IS&quot;</span>
              <span className="contract-line">Purchaser&apos;s Initials</span>
            </div>
            <p className="contract-final">
              {text.salesFinal} <small>{text.signatureNotice}</small>
            </p>
            <div className="contract-sign">
              <span className="contract-line">Purchaser&apos;s Signature</span>
              <span className="contract-line">
                Co-Signer&apos;s Name
                {coPurchaser ? `: ${coPurchaser.name}` : ""}
              </span>
              <span className="contract-line">Co-Signer&apos;s Signature</span>
            </div>
          </div>
        </div>
      </section>

      <section className="contract-page" aria-label="Contract, page 2">
        {mark}
        <div className="contract-terms">
          <div className="contract-bold">
            <h2>{important.heading}</h2>
            <Paragraphs text={important.body} />
            <p className="contract-rights">{text.additionalRights}</p>
            <h3 style={{ textAlign: "center" }}>{safety.heading}</h3>
            <Paragraphs text={safety.body} />
          </div>
          <h3>{terms.heading}</h3>
          <Paragraphs text={terms.body} />
          <div className="contract-bold">
            <h2>{arbitration.heading}</h2>
            <Paragraphs text={arbitration.body} />
            <p className="contract-or">OR</p>
            <h3 style={{ textAlign: "center" }}>{noArbitration.heading}</h3>
            <Paragraphs text={noArbitration.body} />
          </div>
        </div>
      </section>
    </div>
  );
}

function Line({
  label,
  amount,
  strong,
}: {
  label: string;
  amount: string;
  strong: boolean;
}) {
  return (
    <>
      <span className={strong ? "contract-strong" : undefined}>{label}</span>
      <span
        className={
          strong ? "contract-amount contract-strong" : "contract-amount"
        }
      >
        {amount}
      </span>
    </>
  );
}
