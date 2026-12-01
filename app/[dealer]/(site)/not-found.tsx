import Link from "next/link";

export default function SiteNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">We could not find that page</h1>
      <p className="text-muted-foreground">
        The car may have been removed, or the link may be wrong.
      </p>
      <Link
        prefetch={false}
        href="/inventory"
        className="btn-primary flex min-h-11 items-center rounded-md bg-brand px-5 font-medium text-brand-foreground"
      >
        Browse our inventory
      </Link>
    </main>
  );
}
