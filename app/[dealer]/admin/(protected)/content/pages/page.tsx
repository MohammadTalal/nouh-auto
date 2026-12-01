import { PageTitle } from "@/components/admin/AdminParts";
import { FileText } from "lucide-react";
import { ActionForm } from "@/components/admin/ActionForm";
import { ContentNav } from "@/components/admin/ContentNav";
import { AreaField, TextField } from "@/components/admin/fields";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListPages } from "@/lib/db/admin-content";
import { sessionClient } from "@/lib/supabase/session";
import { savePageAction } from "../actions";

const PAGES = [
  ["about", "About", "About us"],
  ["privacy", "Privacy", "Privacy policy"],
  ["terms", "Terms", "Terms of use"],
] as const;

export default async function AdminPagesPage({
  params,
}: PageProps<"/[dealer]/admin/content/pages">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const pages = await adminListPages(await sessionClient(), dealer.id);

  return (
    <main className="flex max-w-3xl flex-col gap-6 p-4">
      <PageTitle icon={FileText} section="settings">
        Content
      </PageTitle>
      <ContentNav current="pages" />
      <p className="text-sm text-muted-foreground">
        You can use Markdown: # for a heading, - for a list, **bold**. The
        Privacy and Terms pages start from a template. Review them with your own
        adviser before you publish.
      </p>

      {PAGES.map(([key, label, defaultTitle]) => {
        const page = pages.find((item) => item.key === key);
        return (
          <section
            key={key}
            className="flex flex-col gap-3 rounded-lg border p-4"
          >
            <h2 className="font-semibold">{label} page</h2>
            <ActionForm
              formKey="page"
              action={savePageAction.bind(null, key)}
              submitLabel={`Save ${label} page`}
            >
              <TextField
                idPrefix={`${key}-`}
                name="title"
                label="Title"
                defaultValue={page?.title ?? defaultTitle}
              />
              <AreaField
                idPrefix={`${key}-`}
                name="contentMd"
                label="Text"
                defaultValue={page?.contentMd}
                rows={14}
              />
            </ActionForm>
          </section>
        );
      })}
    </main>
  );
}
