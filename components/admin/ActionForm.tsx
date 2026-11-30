"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { FORM_PARSERS, type FormKey } from "@/lib/validation/forms";

type Props = {
  formKey: FormKey;
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel?: string;
  resetOnSuccess?: boolean;
  children: React.ReactNode;
};

// checks the form in the browser with the shared parser, then calls the server action
export function ActionForm({
  formKey,
  action,
  submitLabel = "Save",
  resetOnSuccess = false,
  children,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(
    null,
  );

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const checked = FORM_PARSERS[formKey](formData);
    if (!checked.ok) return setNotice({ text: checked.error, bad: true });

    startTransition(async () => {
      const result = await action(formData);
      if (!result.ok) return setNotice({ text: result.error, bad: true });
      setNotice({ text: "Saved.", bad: false });
      if (resetOnSuccess) form.reset();
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {children}
      <div className="flex items-center gap-3">
        <Button type="submit" className="h-11 px-6" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        {notice && (
          <p
            role={notice.bad ? "alert" : "status"}
            className={
              notice.bad
                ? "text-sm text-destructive"
                : "text-sm text-emerald-700"
            }
          >
            {notice.text}
          </p>
        )}
      </div>
    </form>
  );
}
