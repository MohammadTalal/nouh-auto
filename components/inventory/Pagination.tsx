import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
};

export function Pagination({ page, pageSize, total, hrefFor }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;

  const link = (target: number, label: string, enabled: boolean) =>
    enabled ? (
      <Link
        prefetch={false}
        href={hrefFor(target)}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "btn-plain",
          "h-11 px-4",
        )}
      >
        {label}
      </Link>
    ) : (
      <span
        aria-disabled
        className={cn(
          buttonVariants({ variant: "outline" }),
          "btn-plain",
          "h-11 px-4 opacity-40",
        )}
      >
        {label}
      </span>
    );

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-center gap-3 py-4"
    >
      {link(page - 1, "Previous", page > 1)}
      <span className="text-sm">
        Page {Math.min(page, pages)} of {pages}
      </span>
      {link(page + 1, "Next", page < pages)}
    </nav>
  );
}
