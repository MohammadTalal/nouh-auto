import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Platform admin",
  robots: { index: false, follow: false },
};

// placeholder; the platform admin arrives in Phase 8
export default function PlatformPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <h1 className="text-2xl font-semibold">Platform admin</h1>
    </main>
  );
}
