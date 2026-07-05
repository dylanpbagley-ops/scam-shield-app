import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The libSQL/SQLite driver has a native component that must run via Node's
  // require() rather than being pulled through the server bundler.
  serverExternalPackages: ["@libsql/client", "libsql"],
};

export default nextConfig;
