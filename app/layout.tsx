import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { AmbientGlow } from "@/components/ui/ambient-glow";
import { GlobalSignOut } from "@/components/auth/global-sign-out";
import { ActivityHeartbeat } from "@/components/activity-heartbeat";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { CookieBanner } from "@/components/cookie-banner";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const display = DM_Sans({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

// Only for the one or two italic accent words in a headline.
const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const title = "SaaS Founder — Crée ton SaaS avec l'IA, sans savoir coder";
const description =
  "Notre but : que tu crées ton SaaS avec l'IA et que tu encaisses tes premiers paiements dès maintenant. Idée, prompt de build, coach IA et suivi de tes revenus Stripe. Sans expérience, sans code.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "SaaSFounder",
    locale: "fr_FR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${display.variable} ${body.variable} ${serif.variable} ${mono.variable} h-full`}
    >
      <body className="min-h-full bg-canvas text-ink antialiased">
        <AmbientGlow />
        <ActivityHeartbeat />
        <PageViewTracker />
        <GlobalSignOut />
        <CookieBanner />
        {children}
      </body>
    </html>
  );
}
