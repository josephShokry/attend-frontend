import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next-prod",
  outputFileTracingRoot: process.cwd(),
  output: "standalone",
};
export default nextConfig;
