"use client";

import dynamic from "next/dynamic";

const JapanMapView = dynamic(
  () => import("@/components/map/JapanMapView").then((mod) => mod.JapanMapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-slate-400">載入地圖中…</div>
    ),
  }
);

export default function MapPage() {
  return <JapanMapView />;
}
