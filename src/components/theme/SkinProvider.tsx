"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { SKIN_COOKIE, type Skin } from "@/lib/skin";

type SkinContextValue = {
  skin: Skin;
  setSkin: (skin: Skin) => void;
  isEditorial: boolean;
};

const SkinContext = createContext<SkinContextValue | null>(null);

export function SkinProvider({
  initialSkin,
  children,
}: {
  initialSkin: Skin;
  children: React.ReactNode;
}) {
  const [skin, setSkinState] = useState<Skin>(initialSkin);

  // <html data-skin> is already correct on the server render; this keeps it in
  // sync when the visitor flips the switch without a reload.
  useEffect(() => {
    document.documentElement.dataset.skin = skin;
  }, [skin]);

  const setSkin = useCallback((next: Skin) => {
    document.cookie = `${SKIN_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    setSkinState(next);
  }, []);

  return (
    <SkinContext.Provider value={{ skin, setSkin, isEditorial: skin === "editorial" }}>
      {children}
    </SkinContext.Provider>
  );
}

export function useSkin(): SkinContextValue {
  const value = useContext(SkinContext);
  if (!value) throw new Error("useSkin must be used inside <SkinProvider>");
  return value;
}
