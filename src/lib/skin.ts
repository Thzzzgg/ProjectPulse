// The app ships two visual skins so the old and new UI can be compared live:
//   classic   — the original slate/Tailwind dashboard look (unchanged)
//   editorial — the Awwwards-style redesign ("施工図" direction)
// The active skin lives in a cookie so the server render already matches the
// client (no flash of the wrong design on first paint).
export type Skin = "classic" | "editorial";

export const SKIN_COOKIE = "pp-skin";
export const DEFAULT_SKIN: Skin = "editorial";

export const SKIN_LABEL: Record<Skin, string> = {
  classic: "舊版",
  editorial: "新版",
};

export function parseSkin(value: string | undefined | null): Skin {
  return value === "classic" ? "classic" : DEFAULT_SKIN;
}
