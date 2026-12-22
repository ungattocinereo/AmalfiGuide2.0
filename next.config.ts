import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  cacheOnNavigation: false,
  reloadOnOnline: false,
  // Keep the PWA install lightweight. Resources are cached only after they are
  // actually requested through the runtime strategies in src/app/sw.ts.
  globPublicPatterns: [],
  exclude: [/.*/],
});

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Every width, quality and format of a picture is a separate paid
    // transformation on Vercel, so keep the list short.
    deviceSizes: [640, 828, 1200],
    imageSizes: [64, 128, 256, 384],
    qualities: [75],
    // Only the guide's own pictures can go through the optimizer.
    localPatterns: [
      { pathname: '/guide-v2/**', search: '' },
      { pathname: '/guide-webp/**', search: '' },
      { pathname: '/images/**', search: '' },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default withSerwist(withNextIntl(nextConfig));
