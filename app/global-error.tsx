"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

// Last resort when the whole app crashes: report it, and show a way back.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "48px 20px", maxWidth: 480, margin: "0 auto", lineHeight: 1.5 }}>
        <h1 style={{ fontSize: 22 }}>Oups, une erreur est survenue.</h1>
        <p>On a été prévenus automatiquement. Recharge la page, ou reviens dans quelques minutes.</p>
        <Link href="/" style={{ color: "#0fb5b1" }}>
          Retour à l&apos;accueil
        </Link>
      </body>
    </html>
  );
}
