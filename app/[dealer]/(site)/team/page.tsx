import { TeamGrid } from "@/components/site/TeamGrid";
import { listTeam } from "@/lib/db/content";
import { InfoPage } from "../_shared/InfoPage";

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
