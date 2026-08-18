import type { HealthStatus } from "@prisma/client";
import { JAPAN_RINGS } from "@/lib/japan-outline";

// The card's full-bleed visual is drawn from the project's own data: Japan's
// coastline over a coordinate field, with the site plotted on it. No stock
// imagery — the picture differs for every project because the coordinates do.
//
// The viewBox matches the card's aspect ratio and the projection keeps a fixed
// geographic scale, so the country never stretches when a card is portrait.
const LAT_MIN = 30;
const LAT_MAX = 46;
const LNG_MIN = 128;
const LNG_MAX = 146;

// Rough Mercator correction at Japan's mid-latitude, so the silhouette keeps
// its real proportions instead of looking squat.
const LNG_SQUEEZE = Math.cos((38 * Math.PI) / 180);

const PAD = 26;

const LAT_LINES = [45, 40, 35, 30];
const LNG_LINES = [130, 135, 140, 145];

const SIZE: Record<string, { w: number; h: number }> = {
  "16 / 10": { w: 640, h: 400 },
  "4 / 3": { w: 640, h: 480 },
  "3 / 4": { w: 480, h: 640 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function SitePlate({
  lat,
  lng,
  health,
  progress,
  ratio = "16 / 10",
}: {
  lat: number | null;
  lng: number | null;
  health: HealthStatus;
  progress: number;
  ratio?: string;
}) {
  const { w: W, h: H } = SIZE[ratio] ?? SIZE["16 / 10"];

  const unitW = (LNG_MAX - LNG_MIN) * LNG_SQUEEZE;
  const unitH = LAT_MAX - LAT_MIN;
  const scale = Math.min((W - PAD * 2) / unitW, (H - PAD * 2) / unitH);
  const offsetX = (W - unitW * scale) / 2;
  const offsetY = (H - unitH * scale) / 2;

  const xFor = (value: number) =>
    offsetX + (clamp(value, LNG_MIN, LNG_MAX) - LNG_MIN) * LNG_SQUEEZE * scale;
  const yFor = (value: number) => offsetY + (LAT_MAX - clamp(value, LAT_MIN, LAT_MAX)) * scale;

  const located = lat != null && lng != null;
  const x = located ? xFor(lng) : W / 2;
  const y = located ? yFor(lat) : H / 2;
  const mark = health === "DELAYED" ? "var(--alarm)" : "var(--plate-mark)";
  const meshId = `ed-mesh-${W}x${H}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <defs>
        <pattern id={meshId} width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="var(--plate-mesh)" />
        </pattern>
      </defs>

      <rect width={W} height={H} fill="var(--plate)" />
      <rect width={W} height={H} fill={`url(#${meshId})`} />

      {LAT_LINES.map((value) => (
        <g key={`lat-${value}`}>
          <line x1={0} x2={W} y1={yFor(value)} y2={yFor(value)} stroke="var(--plate-grid)" />
          <text
            x={W - 14}
            y={yFor(value) - 6}
            textAnchor="end"
            fill="var(--plate-label)"
            fontSize="10"
            fontFamily="ui-monospace, monospace"
            letterSpacing="1.4"
          >
            {value}°N
          </text>
        </g>
      ))}

      {LNG_LINES.map((value) => (
        <line
          key={`lng-${value}`}
          y1={0}
          y2={H}
          x1={xFor(value)}
          x2={xFor(value)}
          stroke="var(--plate-grid)"
        />
      ))}

      {/* the country itself */}
      {JAPAN_RINGS.map((ring, index) => (
        <polygon
          key={index}
          points={ring.map(([ringLng, ringLat]) => `${xFor(ringLng)},${yFor(ringLat)}`).join(" ")}
          fill="var(--plate-land)"
          stroke="var(--plate-coast)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      ))}

      {/* crosshair on the site */}
      <line x1={0} x2={W} y1={y} y2={y} stroke={mark} strokeOpacity="0.45" />
      <line y1={0} y2={H} x1={x} x2={x} stroke={mark} strokeOpacity="0.45" />

      {located ? (
        <>
          <circle cx={x} cy={y} r="20" fill="none" stroke={mark} strokeOpacity="0.4" />
          {health !== "NORMAL" && (
            <circle
              cx={x}
              cy={y}
              r="34"
              fill="none"
              stroke={health === "DELAYED" ? "var(--alarm)" : "var(--caution-mark)"}
              strokeOpacity="0.75"
              strokeDasharray="3 6"
            />
          )}
          <circle cx={x} cy={y} r="4.5" fill={mark} />
        </>
      ) : (
        <circle
          cx={x}
          cy={y}
          r="22"
          fill="none"
          stroke="var(--plate-mark)"
          strokeOpacity="0.35"
          strokeDasharray="4 6"
        />
      )}

      {/* progress read on the bottom rule */}
      <line x1={14} x2={W - 14} y1={H - 16} y2={H - 16} stroke="var(--plate-grid)" />
      <line
        x1={14}
        x2={14 + ((W - 28) * clamp(progress, 0, 100)) / 100}
        y1={H - 16}
        y2={H - 16}
        stroke="var(--plate-mark)"
        strokeWidth="2"
      />

      <text
        x={W - 14}
        y={H - 26}
        textAnchor="end"
        fill="var(--plate-label)"
        fontSize="11"
        fontFamily="ui-monospace, monospace"
        letterSpacing="1"
      >
        {located ? `${lat.toFixed(4)} / ${lng.toFixed(4)}` : "座標未定位"}
      </text>
    </svg>
  );
}
