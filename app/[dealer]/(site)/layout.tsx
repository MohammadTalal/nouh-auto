import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDealerBySlug } from "@/lib/db/dealers";

// header and footer around every public page
export default async function SiteLayout({
  children,
  params,
}: LayoutProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  return (
    <>
      <SiteHeader dealer={dealer} />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter dealer={dealer} />
    </>
  );
}
