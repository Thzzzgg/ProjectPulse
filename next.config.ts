import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // react-leaflet v4's MapContainer double-initializes its Leaflet map
  // instance under React 18 Strict Mode's dev-only double-invoked effects
  // ("Map container is already initialized"). Disabling Strict Mode is the
  // standard workaround used across the react-leaflet + Next.js ecosystem.
  reactStrictMode: false,
};

export default nextConfig;
