import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AdminNav } from "./AdminNav";

type Props = {
  dealerName: string;
  newLeads: number;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
};

// the frame around every admin page; plain colours, never the dealer's brand
export function AdminShell({
  dealerName,
  newLeads,
  logoutAction,
  children,
}: Props) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
      <aside className="flex items-center justify-between border-b px-4 py-2 md:w-56 md:flex-col md:items-stretch md:justify-start md:border-r md:border-b-0 md:p-0">
        <p className="truncate font-semibold md:border-b md:p-4">
          {dealerName}
        </p>
        <div className="md:flex-1">
          <AdminNav newLeads={newLeads} />
        </div>
        <div className="flex items-center gap-2 md:flex-col md:items-stretch md:border-t md:p-3">
          <Link
            href="/admin/account"
            className="flex min-h-11 items-center rounded-md px-2 text-sm underline"
          >
            Account
          </Link>
          <form action={logoutAction}>
            <Button type="submit" variant="outline" className="h-11 md:w-full">
              Log out
            </Button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
        {children}
      </div>
    </div>
  );
}
