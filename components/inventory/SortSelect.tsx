"use client";

import { useRouter } from "next/navigation";

type Props = {
  value: string;
  options: Array<{ value: string; label: string; href: string }>;
};

// each option carries its own link, so the filters stay in the URL
export function SortSelect({ value, options }: Props) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm">
      Sort
      <select
        value={value}
        onChange={(event) => {
          const next = options.find(
            (option) => option.value === event.target.value,
          );
          if (next) router.push(next.href, { scroll: false });
        }}
        className="h-11 rounded-lg border border-input bg-background px-3"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
