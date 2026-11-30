import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold">Dealer platform: test page</h1>
      <Button className="bg-brand text-brand-foreground">Brand button</Button>
    </main>
  );
}
