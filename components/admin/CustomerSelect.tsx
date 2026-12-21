import { Label } from "@/components/ui/label";

export type CustomerChoice = { id: string; name: string; phone: string };

// one of the dealer's saved customers, picked from a list
export function CustomerSelect({
  id,
  label,
  customers,
  value,
  onChange,
  exclude,
  optional = false,
}: {
  id: string;
  label: string;
  customers: CustomerChoice[];
  value: string;
  onChange: (id: string) => void;
  // the other buyer, who cannot be picked twice
  exclude?: string;
  optional?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className="h-11 rounded-lg border border-input bg-background px-3 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{optional ? "None" : "Pick a customer"}</option>
        {customers
          .filter((customer) => customer.id !== exclude)
          .map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.phone
                ? `${customer.name} · ${customer.phone}`
                : customer.name}
            </option>
          ))}
      </select>
    </div>
  );
}
