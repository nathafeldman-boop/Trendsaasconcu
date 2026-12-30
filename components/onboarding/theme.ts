import { Bricolage_Grotesque, Instrument_Sans, Spline_Sans_Mono } from "next/font/google";

// The questionnaire's and the pricing page's own look: near-black, blue-grey
// accent, these three fonts (globals.css .theme-onboarding for the colours).
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });
const mono = Spline_Sans_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const ONBOARDING_THEME = `theme-onboarding ${display.variable} ${body.variable} ${mono.variable}`;
