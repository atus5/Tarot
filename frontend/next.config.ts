import { lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { isPrivateFileName } from "./src/lib/private-files";

const publicDir = join(process.cwd(), "public");
if (lstatSync(publicDir).isSymbolicLink() ||
    readdirSync(publicDir, { withFileTypes: true, recursive: true })
      .some((entry) => entry.isSymbolicLink() || isPrivateFileName(entry.name))) {
  throw new Error("Keep environment files, credentials and symbolic links outside frontend/public.");
}

if (Object.keys(process.env).some((name) =>
  name.startsWith("NEXT_PUBLIC_") &&
  /(?:^|_)(?:KEY|SECRET|TOKEN|PASSWORD|CREDENTIALS?)(?:_|$)/i.test(name.slice("NEXT_PUBLIC_".length))
)) {
  throw new Error("Keep secrets in server-side environment variables without the NEXT_PUBLIC_ prefix.");
}

const config: NextConfig = {
  ...(process.env.TAROT_BUILD_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default config;
