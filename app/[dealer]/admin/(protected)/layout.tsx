import { Button } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { logout } from "../actions";

// every page under here needs a logged-in member of this dealer
export default async function ProtectedLayout({
  children,
  params,
}: LayoutProps<"/[dealer]/admin">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">{dealer.name}</span>
        <form action={logout}>
          <Button type="submit" variant="outline" className="h-11">
            Log out
          </Button>
        </form>
      </header>
      {children}
    </div>
  );
}
