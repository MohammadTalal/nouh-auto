import { inCity } from "@/lib/seo/meta";
import { TeamGrid } from "@/components/site/TeamGrid";
import { listTeam } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";
import { siteMetadata } from "../_shared/metadata";

// rendered on the server and cached per dealer: complete HTML on every load
export const ensureStatic = "navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/team">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Our Team | ${dealer.name}`,
    description: `Meet the team at ${dealer.name}${inCity(dealer)}.`,
    path: "/team",
  }));
}
export default async function TeamPage({
  params,
}: PageProps<"/[dealer]/team">) {
  const { dealer: slug } = await params;

  return (
    <InfoPage
      slug={slug}
      title={() => "Our team"}
      isOn={(dealer) => dealer.features.team}
    >
      {async (dealer) => <TeamGrid members={await listTeam(dealer.id)} />}
    </InfoPage>
  );
}
