import type { NextConfig } from "next";
import os from "node:os";

// Phones on the same Wi-Fi open the public passport via this machine's LAN IP,
// so allow those origins for dev assets and Server Actions.
const lanHosts = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => i!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: lanHosts,
  devIndicators: false, // keep the dev badge off the passport pages (phone demos, video)
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  serverExternalPackages: ["postgres"],
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb", // evidence uploads (PDF reports)
      allowedOrigins: lanHosts.map((h) => `${h}:5016`),
    },
  },
};

export default nextConfig;
