// Browser only. The one place a component reaches the database (SPEC 16):
// a server action per page view would cost hosting credits. It is a plain
// fetch, so the full Supabase library is not downloaded on public pages.
export async function recordVehicleView(vehicleId: string): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;

  await fetch(`${url}/rest/v1/rpc/increment_vehicle_view`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_vehicle_id: vehicleId }),
    keepalive: true,
  });
}
