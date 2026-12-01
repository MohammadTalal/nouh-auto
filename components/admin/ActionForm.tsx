"use client";

import { CircleAlert, CircleCheck, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { FORM_PARSERS, type FormKey } from "@/lib/validation/forms";

type Props = {
  formKey: FormKey;
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel?: string;
  resetOnSuccess?: boolean;
  // keeps the Save button in view at the top of a long page, under the settings tabs
  stickySave?: boolean;
  children: React.ReactNode;
};

type Notice = { text: string; bad: boolean; at: number };

// checks the form in the browser with the shared parser, then calls the server action
export function ActionForm({
  formKey,
  action,
  submitLabel = "Save",
  resetOnSuccess = false,
  stickySave = false,
  children,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<Notice | null>(null);
  // the large message at the top of the screen; it leaves by itself after a save
  const [banner, setBanner] = useState(false);

  useEffect(() => {
    if (!notice || notice.bad) return;
    const timer = setTimeout(() => setBanner(false), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  // "Unsaved changes": the form's values now, against what was last saved
  const formRef = useRef<HTMLFormElement>(null);
  const savedValues = useRef<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const values = () =>
    formRef.current
      ? JSON.stringify(
          [...new FormData(formRef.current).entries()].filter(
            ([, value]) => typeof value === "string",
          ),
        )
      : "";
  useEffect(() => {
    savedValues.current = values();
  }, []);
  // a click may change a value a moment later (a theme, a tile), so look after it settles
  const checkSoon = () =>
    setTimeout(() => {
      if (savedValues.current !== null) {
        setDirty(values() !== savedValues.current);
      }
    }, 60);

  const show = (text: string, bad: boolean) => {
    setNotice({ text, bad, at: Date.now() });
    setBanner(true);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const checked = FORM_PARSERS[formKey](formData);
    if (!checked.ok) return show(checked.error, true);

    startTransition(async () => {
      const result = await action(formData);
      if (!result.ok) return show(result.error, true);
      show("Saved.", false);
      if (resetOnSuccess) form.reset();
      savedValues.current = values();
      setDirty(false);
      router.refresh();
    });
  };

  const saveRow = (
    <div
      className={cn(
        "flex items-center gap-3",
        stickySave &&
          "sticky top-[61px] z-10 -mx-4 border-b bg-background px-4 py-2",
      )}
    >
      <Button type="submit" className="h-11 px-6" disabled={pending}>
        <Save aria-hidden className="size-4" />
        {pending ? "Saving…" : submitLabel}
      </Button>
      {dirty && !pending && (
        <p className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
          <span aria-hidden className="size-2 rounded-full bg-amber-500" />
          Unsaved changes
        </p>
      )}
      {/* an error stays; "Saved." gives way once something is changed again */}
      {notice && (notice.bad || !dirty) && (
        <p
          role={notice.bad ? "alert" : "status"}
          className={
            notice.bad
              ? "text-sm text-destructive"
              : "text-sm text-emerald-700 dark:text-emerald-400"
          }
        >
          {notice.text}
        </p>
      )}
    </div>
  );

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onInputCapture={checkSoon}
      onChangeCapture={checkSoon}
      onClickCapture={checkSoon}
      noValidate
      className="flex flex-col gap-4"
    >
      {stickySave && saveRow}
      {children}
      {!stickySave && saveRow}

      {notice && banner && (
        <div
          className={cn(
            "fixed top-4 left-1/2 z-50 flex w-[min(92vw,34rem)] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-2xl",
            notice.bad ? "bg-red-700" : "bg-emerald-700",
          )}
        >
          {notice.bad ? (
            <CircleAlert className="size-6 shrink-0" />
          ) : (
            <CircleCheck className="size-6 shrink-0" />
          )}
          <span className="flex-1">
            {notice.bad
              ? "Something needs fixing. See the message next to the Save button."
              : "Your changes are saved and live on your site."}
          </span>
          {!notice.bad && (
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-lg bg-white/15 px-3 underline"
            >
              View site
            </a>
          )}
          <button
            type="button"
            aria-label="Close this message"
            onClick={() => setBanner(false)}
            className="flex size-11 items-center justify-center rounded-lg text-lg hover:bg-white/15"
          >
            ×
          </button>
        </div>
      )}
    </form>
  );
}
