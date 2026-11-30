import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldProps = {
  name: string;
  label: string;
  defaultValue?: string | number | null;
  hint?: string;
  idPrefix?: string;
};

// plain labelled inputs for the admin forms
export function TextField({
  name,
  label,
  defaultValue,
  hint,
  idPrefix = "",
  ...input
}: FieldProps & Omit<React.ComponentProps<"input">, "defaultValue" | "name">) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idPrefix + name}>{label}</Label>
      <Input
        id={idPrefix + name}
        name={name}
        defaultValue={defaultValue ?? ""}
        className="h-11"
        {...input}
      />
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function AreaField({
  name,
  label,
  defaultValue,
  hint,
  idPrefix = "",
  rows = 4,
}: FieldProps & { rows?: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idPrefix + name}>{label}</Label>
      <textarea
        id={idPrefix + name}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        className="w-full rounded-lg border border-input bg-background p-3 text-sm"
      />
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function CheckField({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        name={name}
        className="size-5"
        defaultChecked={defaultChecked}
      />
      {label}
    </label>
  );
}
