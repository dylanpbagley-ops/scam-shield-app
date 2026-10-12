import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The libSQL/SQLite driver has a native component that must run via Node's
  // require() rather than being pulled through the server bundler.
  serverExternalPackages: ["@libsql/client", "libsql"],
  async headers() {
    return [{ source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] }];
  },
};

export default nextConfig;
