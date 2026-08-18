import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono, Archivo } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { SkinProvider } from "@/components/theme/SkinProvider";
import { AppShell } from "@/components/layout/AppShell";
import { parseSkin, SKIN_COOKIE } from "@/lib/skin";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Display face for the editorial skin: a variable grotesk that can be pushed
// wide and heavy for headlines, next to Geist Mono for all data/labels.
const archivo = Archivo({
  variable: "--font-display-sans",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "ProjectPulse",
  description: "全流程專案進度與地圖管理網站",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read on the server so the first paint already uses the chosen skin.
  const skin = parseSkin((await cookies()).get(SKIN_COOKIE)?.value);

  return (
    <html lang="zh-Hant" data-skin={skin}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} antialiased`}
      >
        <Providers>
          <RealtimeProvider>
            <SkinProvider initialSkin={skin}>
              <AppShell>{children}</AppShell>
            </SkinProvider>
          </RealtimeProvider>
        </Providers>
      </body>
    </html>
  );
}
