import "server-only";
import type { SessionClient } from "@/lib/supabase/session";

// Connecting and disconnecting Google (SPEC 26.5). Both run as the signed-in
// member through database functions that check membership; the encrypted
// token never reaches a browser.

export async function adminSaveGoogleConnection(
  supabase: SessionClient,
  dealerId: string,
  connection: {
    tokenCipher: string;
    account: string;
    location: string;
    title: string;
    mapsUrl: string | null;
  },
): Promise<boolean> {
  const { error } = await supabase.rpc("set_google_connection", {
    target_dealer: dealerId,
    token_cipher: connection.tokenCipher,
    account: connection.account,
    location: connection.location,
    location_title: connection.title,
    maps_url: connection.mapsUrl ?? "",
  });
  return !error;
}

// clears the connection and returns the encrypted token it removed, if any
export async function adminClearGoogleConnection(
  supabase: SessionClient,
  dealerId: string,
): Promise<{ ok: boolean; tokenCipher: string | null }> {
  const { data, error } = await supabase.rpc("clear_google_connection", {
    target_dealer: dealerId,
  });
  return { ok: !error, tokenCipher: typeof data === "string" ? data : null };
}
