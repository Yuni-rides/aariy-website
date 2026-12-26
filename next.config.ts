import type { NextConfig } from "next";

// Product images move to the S3 + CDN bucket once the API is live (SOW §5).
// Set NEXT_PUBLIC_CDN_HOST to the CDN hostname and it is allowed here automatically.
const cdnHost = process.env.NEXT_PUBLIC_CDN_HOST;

const apiBaseUrl = (process.env.API_BASE_URL ?? "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Return photos (up to 3 × 4 MB) and profile photos go through server actions.
    serverActions: { bodySizeLimit: "13mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Only the widths the API makes (STORE_IMAGE_WIDTHS in aariy-api); any other width is refused.
    deviceSizes: [640, 828, 1080, 1440, 1920],
    imageSizes: [96, 160, 240, 320, 480],
    remotePatterns: cdnHost ? [{ protocol: "https", hostname: cdnHost }] : [],
  },
  // Uploaded photos, resized by the API (src/lib/media-loader.ts). Same-site, so the CDN keeps them.
  async rewrites() {
    return [{ source: "/media/:width/:key*", destination: `${apiBaseUrl}/store/images/:width/:key*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
