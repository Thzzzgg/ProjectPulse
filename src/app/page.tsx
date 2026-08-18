"use client";

import { useSkin } from "@/components/theme/SkinProvider";
import { ClassicHome } from "@/components/home/ClassicHome";
import { EditorialHome } from "@/components/home/EditorialHome";

export default function Home() {
  const { isEditorial } = useSkin();
  return isEditorial ? <EditorialHome /> : <ClassicHome />;
}
