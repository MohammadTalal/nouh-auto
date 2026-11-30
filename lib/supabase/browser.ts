import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/db/types";
import { supabaseEnv } from "./env";

// browser client, only for file uploads and the view counter
export function browserClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient<Database>(url, key);
}
