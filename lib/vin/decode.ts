import "server-only";
import {
  isVpicSuccess,
  mapVpicResult,
  type DecodedVin,
  type VpicResult,
} from "./map";

const ENDPOINT = "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues";

// asks NHTSA vPIC to decode a VIN; returns null when it fails or times out
export async function decodeVin(vin: string): Promise<DecodedVin | null> {
  try {
    const response = await fetch(`${ENDPOINT}/${vin}?format=json`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { Results?: VpicResult[] };
    const result = body.Results?.[0];
    return result && isVpicSuccess(result) ? mapVpicResult(result) : null;
  } catch {
    return null;
  }
}
