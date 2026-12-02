import * as Sentry from "@sentry/nextjs";

// Errors in the proxy (proxy.ts) and edge routes. Off until NEXT_PUBLIC_SENTRY_DSN is set.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.VERCEL_ENV ?? "development",
  // Minors among the visitors: no user details, cookies or request bodies
  // (signup forms carry emails). Headers and URLs keep their sensitive values filtered.
  dataCollection: { userInfo: false, cookies: false, httpBodies: [] },
  tracesSampleRate: 0.1,
});
