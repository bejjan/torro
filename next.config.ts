import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Dev only: let other machines on the LAN use the dev server (by private IP or Bonjour name).
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  agentRules: false,
};

export default nextConfig;
