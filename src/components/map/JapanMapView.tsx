"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { MapContainer, TileLayer } from "react-leaflet";
import { useProjects } from "@/hooks/useProjects";
import { useProjectsOverviewRealtime } from "@/hooks/useProjectsOverviewRealtime";
import { useSkin } from "@/components/theme/SkinProvider";
import { usePrefersDark } from "@/hooks/usePrefersDark";
import { ProjectMarker } from "./ProjectMarker";

const JAPAN_CENTER: [number, number] = [36.5, 138.0];
const DEFAULT_ZOOM = 5;

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const CARTO_ATTRIBUTION = `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`;

// Editorial uses a neutral basemap — grey on paper, near-black in dark — so the
// only colour on screen is still a site that needs attention. Classic keeps
// standard OSM tiles.
const TILES = {
  classic: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: OSM_ATTRIBUTION,
  },
  editorial: {
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution: CARTO_ATTRIBUTION,
  },
  editorialDark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: CARTO_ATTRIBUTION,
  },
} as const;

export function JapanMapView() {
  const { data: projects, isLoading, isError } = useProjects();
  const { skin, isEditorial } = useSkin();
  const prefersDark = usePrefersDark();
  useProjectsOverviewRealtime();

  const pinnedProjects = (projects ?? []).filter(
    (p): p is typeof p & { lat: number; lng: number } => p.lat != null && p.lng != null
  );
  // Projects whose address never resolved to coordinates would otherwise be
  // invisible on a map-only homepage — surface them so they stay reachable.
  const unpinnedProjects = (projects ?? []).filter((p) => p.lat == null || p.lng == null);
  const dark = isEditorial && prefersDark;
  const tiles = dark ? TILES.editorialDark : TILES[skin];

  return (
    <div className="relative h-full w-full">
      {isLoading && (
        <div
          className={`absolute inset-0 z-[1000] flex items-center justify-center ${
            isEditorial ? "ed-mono bg-[var(--paper)]/70" : "bg-white/70 text-slate-500"
          }`}
        >
          {isEditorial ? "讀取地圖中" : "載入地圖中…"}
        </div>
      )}
      {isError && (
        <div
          className={`absolute inset-0 z-[1000] flex items-center justify-center ${
            isEditorial ? "ed-mono bg-[var(--paper)]/70 text-[var(--alarm-ink)]" : "bg-white/70 text-red-600"
          }`}
        >
          {isEditorial ? "讀不到專案清單。重新整理頁面再試一次。" : "讀取專案清單失敗，請稍後再試。"}
        </div>
      )}

      <MapContainer
        key={`${skin}-${dark}`}
        center={JAPAN_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer attribution={tiles.attribution} url={tiles.url} />
        {pinnedProjects.map((project) => (
          <ProjectMarker key={project.id} project={project} />
        ))}
      </MapContainer>

      {isEditorial && (
        <div className="ed-panel pointer-events-none absolute left-4 top-4 z-[1000] px-4 py-3">
          <p className="ed-eyebrow ed-eyebrow--ink">現場分布 / Map</p>
          <p className="ed-mono mt-2">
            {pinnedProjects.length} 個已定位 · 顏色 = 健康狀況 · 字 = 目前階段
          </p>
        </div>
      )}

      {unpinnedProjects.length > 0 &&
        (isEditorial ? (
          <div className="ed-panel absolute bottom-4 left-4 z-[1000] max-w-xs border-[var(--alarm)] px-4 py-3">
            <p className="ed-eyebrow text-[var(--alarm-ink)]">
              {unpinnedProjects.length} 個現場還沒有座標
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {unpinnedProjects.map((project) => (
                <li key={project.id}>
                  <Link href={`/projects/${project.id}`} className="ed-mono underline">
                    {project.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="absolute bottom-3 left-3 z-[1000] max-w-xs rounded-lg border border-amber-300 bg-white/95 p-3 text-sm shadow-lg">
            <p className="mb-1.5 font-medium text-amber-700">
              {unpinnedProjects.length} 個專案尚未定位地圖座標
            </p>
            <ul className="flex flex-col gap-1">
              {unpinnedProjects.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-slate-600 underline hover:text-slate-900"
                  >
                    {project.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}
