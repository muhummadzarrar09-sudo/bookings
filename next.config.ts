import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    '0.0.0.0',
    'localhost',
    '127.0.0.1',
    '21.0.9.98',
  ],
};

export default nextConfig;
