const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "ProjectPulse/0.1 (internal project-management tool)";

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
};

// Server-side only: proxies Nominatim (OpenStreetMap), free/keyless,
// appropriate for internal/low-volume use. Callers must respect the
// ~1 req/sec Nominatim usage policy themselves (fine for interactive
// create/edit forms; batch scripts must throttle between calls).
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("q", address);
  url.searchParams.set("format", "json");
  url.searchParams.set("countrycodes", "jp");
  url.searchParams.set("limit", "1");

  const response = await fetch(url.toString(), {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!response.ok) {
    throw new Error(`Nominatim request failed: ${response.status}`);
  }

  const results = (await response.json()) as { lat: string; lon: string; display_name: string }[];
  if (results.length === 0) {
    return null;
  }

  const [first] = results;
  return {
    lat: Number.parseFloat(first.lat),
    lng: Number.parseFloat(first.lon),
    displayName: first.display_name,
  };
}
