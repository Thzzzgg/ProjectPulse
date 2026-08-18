"use client";

import { Marker, Popup } from "react-leaflet";
import { getMarkerIcon } from "@/lib/map-icon";
import { useSkin } from "@/components/theme/SkinProvider";
import { usePrefersDark } from "@/hooks/usePrefersDark";
import { ProjectPopupCard } from "./ProjectPopupCard";
import type { ProjectListItem } from "@/lib/types";

export function ProjectMarker({ project }: { project: ProjectListItem & { lat: number; lng: number } }) {
  const { skin } = useSkin();
  const prefersDark = usePrefersDark();

  return (
    <Marker
      position={[project.lat, project.lng]}
      icon={getMarkerIcon(project, skin, skin === "editorial" && prefersDark)}
    >
      <Popup>
        <ProjectPopupCard project={project} />
      </Popup>
    </Marker>
  );
}
