import L from "leaflet";
import { HEALTH_COLOR, PHASE_GLYPH, PHASE_ICON } from "@/lib/ui";
import type { Skin } from "@/lib/skin";
import type { ProjectListItem } from "@/lib/types";

// Editorial markers stay monochrome unless the site needs attention, matching
// the rest of that skin: black = fine, amber = warning, vermilion = delayed.
const EDITORIAL_COLOR = {
  NORMAL: "#0e0e0e",
  WARNING: "#8a6208",
  DELAYED: "#ff3d00",
} as const;

const EDITORIAL_COLOR_DARK = {
  NORMAL: "#f2f1ec",
  WARNING: "#e0b44a",
  DELAYED: "#ff5a26",
} as const;

// Encodes three signals in one marker: colour = health, glyph = current
// phase, badge = progress %. Only ever called from client-only map
// components (dynamically imported with ssr:false), since `leaflet` touches
// the DOM at construction time.
export function getMarkerIcon(
  project: ProjectListItem,
  skin: Skin = "classic",
  dark = false
): L.DivIcon {
  const health = project.healthOverride ?? project.healthStatus;

  if (skin === "editorial") {
    const color = dark ? EDITORIAL_COLOR_DARK[health] : EDITORIAL_COLOR[health];
    const edge = dark ? "#0e0e0f" : "#ffffff";
    const badgeBg = dark ? "#17171a" : "#ffffff";
    const html = `
      <div style="position:relative;width:34px;height:34px;">
        <div style="
          width:34px;height:34px;
          background:${color};border:1px solid ${edge};
          box-shadow:0 1px 6px rgba(0,0,0,.35);
          display:flex;align-items:center;justify-content:center;
          color:${dark ? "#0e0e0f" : "#fff"};font-size:15px;font-weight:700;line-height:1;
        ">${PHASE_GLYPH[project.currentPhase]}</div>
        <div style="
          position:absolute;bottom:-9px;left:0;
          background:${badgeBg};border:1px solid ${color};
          font-family:ui-monospace,monospace;font-size:9px;
          padding:0 3px;color:${color};line-height:1.5;white-space:nowrap;
        ">${project.overallProgress}%</div>
      </div>
    `;
    return L.divIcon({ html, className: "", iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -20] });
  }

  const color = HEALTH_COLOR[health];
  const glyph = PHASE_ICON[project.currentPhase];

  const html = `
    <div style="position:relative;width:36px;height:36px;">
      <div style="
        width:36px;height:36px;border-radius:50%;
        background:${color};border:2px solid white;
        box-shadow:0 1px 4px rgba(0,0,0,.45);
        display:flex;align-items:center;justify-content:center;
        font-size:16px;line-height:1;
      ">${glyph}</div>
      <div style="
        position:absolute;bottom:-4px;right:-6px;
        background:white;border:1px solid ${color};border-radius:9999px;
        font-size:9px;font-weight:700;padding:1px 4px;color:${color};
        line-height:1.3;white-space:nowrap;
      ">${project.overallProgress}%</div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });
}
