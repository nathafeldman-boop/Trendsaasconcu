import * as Sentry from "@sentry/nextjs";

// Errors in visitors' browsers (questionnaire, pricing, simulation…), with a
// replay of the minute before each error, all text and inputs masked.
// Off until NEXT_PUBLIC_SENTRY_DSN is set.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  // Minors among the visitors: no user details, cookies or request bodies
  // (signup forms carry emails). Headers and URLs keep their sensitive values filtered.
  dataCollection: { userInfo: false, cookies: false, httpBodies: [] },
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  integrations: [Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true })],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
