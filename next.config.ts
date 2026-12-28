import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/dashboard", destination: "/", permanent: true },
      { source: "/trainer", destination: "/", permanent: true },
      { source: "/pokemon", destination: "/", permanent: true },
      { source: "/pokemon/:path*", destination: "/", permanent: true },
      { source: "/rulebook", destination: "/reference", permanent: true },
    ];
  },
};

export default nextConfig;
