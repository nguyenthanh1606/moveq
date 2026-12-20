// Next.js config: the libSQL client ships native bindings and must stay external to the bundle.
import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
};

export default config;
