import type { NextConfig } from "next";

const backendUrl = (process.env.TAROT_API_ORIGIN || "http://localhost:8080").replace(/\/+$/, "");

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/readings",
        destination: `${backendUrl}/api/readings`,
      },
    ];
  },
};

export default config;
