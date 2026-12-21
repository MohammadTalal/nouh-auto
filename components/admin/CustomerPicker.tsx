"use client";

import { X } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type PickedCustomer = { id: string; name: string; phone: string };

type Props = {
  label: string;
  picked: PickedCustomer | null;
  onPick: (customer: PickedCustomer | null) => void;
  search: (text: string) => Promise<PickedCustomer[]>;
  // a customer who cannot be picked here (the other buyer)
  exclude?: string;
};

// search the dealer's customers by name, phone or email, then pick one
export function CustomerPicker({
  label,
  picked,
  onPick,
  search,
  exclude,
}: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [found, setFound] = useState<PickedCustomer[]>([]);
  const [searched, setSearched] = useState(false);
  const [, startTransition] = useTransition();

  // waits for a short pause in typing before it searches
  useEffect(() => {
    if (text.trim().length < 2) return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        const rows = await search(text);
        setFound(rows.filter((row) => row.id !== exclude));
        setSearched(true);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [text, search, exclude]);

  if (picked) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3">
          <span className="text-sm">
            <span className="font-medium">{picked.name}</span>
            {picked.phone && (
              <span className="text-muted-foreground"> · {picked.phone}</span>
            )}
          </span>
          <Button
            type="button"
            variant="ghost"
            className="size-11"
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={() => onPick(null)}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
    );
  }

  const short = text.trim().length < 2;
  return (
    <div className="relative flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="search"
        className="h-11"
        placeholder="Name, phone or email"
        autoComplete="off"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setSearched(false);
        }}
      />
      {!short && searched && (
        <ul
          aria-label={`${label}: results`}
          className="flex flex-col divide-y rounded-lg border bg-background"
        >
          {found.length === 0 ? (
            <li className="p-3 text-sm text-muted-foreground">
              No customer found.
            </li>
          ) : (
            found.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    onPick(customer);
                    setText("");
                    setFound([]);
                  }}
                >
                  <span className="font-medium">{customer.name}</span>
                  {customer.phone && (
                    <span className="text-muted-foreground">
                      {customer.phone}
                    </span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
