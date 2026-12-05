import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      "/sms-consent/kikrealty/:path*",
      "/dashboard/settings/sms-consent",
      "/dashboard",
      "/dashboard/goals/:path*",
    ].map((source) => ({
      source,
      headers: [
        {
          key: "Content-Security-Policy",
          value:
            "default-src 'self'; script-src 'self' 'unsafe-inline' https://clerk.myari.io https://*.clerk.accounts.dev; connect-src 'self' https://clerk.myari.io https://*.clerk.accounts.dev; img-src 'self' data: https://img.clerk.com https://img.clerk.dev https://lh3.googleusercontent.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; frame-src https://clerk.myari.io https://*.clerk.accounts.dev; form-action 'self'; base-uri 'self'; frame-ancestors 'none'",
        },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "no-store" },
      ],
    }));
  },
  outputFileTracingIncludes: {
    "/api/campaign-materials/*": ["./private/campaign-materials/*.pdf"],
    "/api/marketing/playbook": [
      "./resources/myari-agent-follow-up-playbook.pdf",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "img.clerk.com",
      },
    ],
  },
  turbopack: {
    root: process.cwd(),
  },
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: [
        "**/node_modules/**",
        "**/stitch_voicereach_enterprise_crm/**",
        "**/.next/**",
      ],
    };
    return config;
  },
};

export default nextConfig;
