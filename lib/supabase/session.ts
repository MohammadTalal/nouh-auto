import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/db/types";
import { supabaseEnv } from "./env";

// client that acts as the logged-in user, for everything under /admin
export async function sessionClient() {
  const { url, key } = supabaseEnv();
  const store = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) =>
            store.set(name, value, options),
          );
        } catch {
          // server components cannot set cookies; proxy.ts refreshes them
        }
      },
    },
  });
}

export type SessionClient = Awaited<ReturnType<typeof sessionClient>>;
