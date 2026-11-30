import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { supabaseEnv } from "./env";

// anonymous client with no cookies, for cached public reads
export function publicClient() {
  const { url, key } = supabaseEnv();
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
