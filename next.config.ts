// Next.js config: better-sqlite3 is a native module and must stay external to the bundle.
import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
};

export default config;
