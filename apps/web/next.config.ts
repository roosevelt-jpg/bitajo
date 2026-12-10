import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@bitajo/shared", "@bitajo/db"],
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
