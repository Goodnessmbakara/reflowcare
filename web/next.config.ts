import type { NextConfig } from "next";

const API = process.env.REFLOWCARE_API_URL || "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      { source: "/command-center", destination: "/app", permanent: false },
      { source: "/app/tracker", destination: "/app", permanent: false },
      { source: "/app/overview", destination: "/app/radar", permanent: false },
      { source: "/app/simulate", destination: "/app/moves", permanent: false },
      { source: "/app/supply", destination: "/app/rescue", permanent: false },
      { source: "/app/eco", destination: "/app/receipts", permanent: false },
      { source: "/app/autopilot", destination: "/app/activity", permanent: false },
      { source: "/app/audit", destination: "/app/activity", permanent: false },
      {
        source: "/app/country/:iso3",
        destination: "/app/radar?iso3=:iso3",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
