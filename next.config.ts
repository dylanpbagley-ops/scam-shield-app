import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The libSQL/SQLite driver has a native component that must run via Node's
  // require() rather than being pulled through the server bundler.
  serverExternalPackages: ["@libsql/client", "libsql"],
  experimental: {
    // Enables React's <ViewTransition> for the check/practice reveal morphs
    // and cross-route navigation transitions (see app/globals.css and
    // app/layout.tsx for the accompanying CSS + anchored nav bar).
    viewTransition: true,
  },
};

export default nextConfig;
