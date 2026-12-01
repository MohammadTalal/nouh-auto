import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { FileText, Users } from "lucide-react";
import { ActionForm } from "@/components/admin/ActionForm";
import { AssetUploader } from "@/components/admin/AssetUploader";
import { ContentNav } from "@/components/admin/ContentNav";
import { TextField } from "@/components/admin/fields";
import { RowButtons } from "@/components/admin/RowButtons";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListTeam, type AdminTeamMember } from "@/lib/db/admin-content";
import { sessionClient } from "@/lib/supabase/session";
import {
  deleteRowAction,
  moveRowAction,
  saveTeamMemberAction,
  saveTeamPhotoAction,
  setPublishedAction,
} from "../actions";

function TeamFields({ member }: { member?: AdminTeamMember }) {
  const prefix = `${member?.id ?? "new"}-`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        idPrefix={prefix}
        name="name"
        label="Name"
        defaultValue={member?.name}
      />
      <TextField
        idPrefix={prefix}
        name="title"
        label="Job title"
        defaultValue={member?.title}
      />
      <TextField
        idPrefix={prefix}
        name="email"
        label="Email"
        type="email"
        defaultValue={member?.email}
      />
      <TextField
        idPrefix={prefix}
        name="phone"
        label="Phone"
        type="tel"
        defaultValue={member?.phone}
      />
    </div>
  );
}

export default async function AdminTeamPage({
  params,
}: PageProps<"/[dealer]/admin/content/team">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const team = await adminListTeam(await sessionClient(), dealer.id);

  return (
    <main className="flex max-w-3xl flex-col gap-6 p-4">
      <PageTitle icon={FileText} section="settings">
        Content
      </PageTitle>
      <ContentNav current="team" />

      <section className="flex flex-col gap-3 rounded-lg border p-4">
        <h2 className="font-semibold">Add a team member</h2>
        <ActionForm
          formKey="team"
          action={saveTeamMemberAction.bind(null, null)}
          submitLabel="Add team member"
          resetOnSuccess
        >
          <TeamFields />
        </ActionForm>
      </section>

      {team.length === 0 ? (
        <EmptyState icon={Users} title="No team members yet." />
      ) : (
        <ul className="flex flex-col gap-3">
          {team.map((member, index) => (
            <li
              key={member.id}
              className="flex flex-col gap-3 rounded-lg border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {member.name}
                  {member.title ? ` · ${member.title}` : ""}
                  {!member.isPublished && (
                    <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Hidden
                    </span>
                  )}
                </p>
                <RowButtons
                  name={member.name}
                  isPublished={member.isPublished}
                  isFirst={index === 0}
                  isLast={index === team.length - 1}
                  onMove={moveRowAction.bind(null, "team_members", member.id)}
                  onPublish={setPublishedAction.bind(
                    null,
                    "team_members",
                    member.id,
                  )}
                  onDelete={deleteRowAction.bind(
                    null,
                    "team_members",
                    member.id,
                  )}
                />
              </div>
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center text-sm underline">
                  Edit {member.name}
                </summary>
                <div className="flex flex-col gap-4 pt-3">
                  <ActionForm
                    formKey="team"
                    action={saveTeamMemberAction.bind(null, member.id)}
                  >
                    <TeamFields member={member} />
                  </ActionForm>
                  <AssetUploader
                    label="Photo"
                    kind="team"
                    dealerId={dealer.id}
                    memberId={member.id}
                    currentUrl={member.photoUrl}
                    save={saveTeamPhotoAction.bind(null, member.id)}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
