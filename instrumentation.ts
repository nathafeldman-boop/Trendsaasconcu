import * as Sentry from "@sentry/nextjs";

// Next.js calls this once per server instance: load the Sentry setup of the
// runtime it runs in.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./sentry.server.config");
  if (process.env.NEXT_RUNTIME === "edge") await import("./sentry.edge.config");
}

// Every error Next.js catches on the server, with the route and request.
export const onRequestError = Sentry.captureRequestError;
