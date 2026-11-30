// the typed result every server action returns
export type ActionResult<T = undefined> =
  { ok: true; data?: T } | { ok: false; error: string };
