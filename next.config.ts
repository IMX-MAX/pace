import type { NextConfig } from "next";
import { contentSecurityPolicy } from "./src/lib/csp";

/** Pages that src/proxy.ts gives a stricter policy. */
const INSIDE = "app(?:/|$)|onboarding(?:/|$)|p/|invite/|sign-in$|sign-up$|forgot-password$|reset-password$";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=()" },
      ],
    },
    { source: `/((?!api/|${INSIDE}).*)`, headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy() }] },
  ],
  // The guides used to live at /resources. Old links still work.
  redirects: async () => [
    { source: "/resources", destination: "/guides", permanent: true },
    { source: "/resources/:slug", destination: "/guides/:slug", permanent: true },
  ],
  experimental: { serverActions: { bodySizeLimit: "4.4mb" }, globalNotFound: true },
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
