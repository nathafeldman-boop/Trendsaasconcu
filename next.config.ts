import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { MERGED } from "./lib/seo/merged";

const nextConfig: NextConfig = {
  // The old address (saasfounder.fr) sends visitors, and its Google rankings,
  // to the same page on the current one. API calls are left alone.
  async redirects() {
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "(?:www\\.)?saasfounder\\.fr" }],
        destination: "https://www.saasfounder.eu/:path",
        permanent: true,
      },
      ...Object.entries(MERGED).map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
};

// Sentry: readable stack traces (source maps uploaded at build time when
// SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set on Vercel), and
// browser reports sent through /monitoring so ad blockers don't drop them.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
});
