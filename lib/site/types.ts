import type { Advice } from "@/lib/audience/types";

// "Mon site": what we read on the member's page. Shared with the browser.

export type Check = { id: string; tone: "ok" | "warn" | "bad"; title: string; text: string; /** To paste into their coding tool. */ prompt?: string };

export type SiteReport = {
  url: string;
  reachable: boolean;
  /** Why it couldn't be read. */
  problem?: string;
  title: string | null;
  description: string | null;
  h1: string | null;
  image: string | null;
  price: string | null;
  buttons: string[];
  /** The sentences of the page, to see what changes. */
  lines: string[];
  /** The site lets itself be shown inside another page. */
  embeddable: boolean;
  ms: number;
  checks: Check[];
};

export type SiteState = {
  url: string;
  checkedAt: string | null;
  report: SiteReport | null;
  history: { at: string; changes: string[] }[];
  advice: Advice | null;
};

export type DnsResult = {
  domain: string;
  apex: string[];
  www: string[];
  nameservers: string[];
  /** What the values point to, when we recognise it. */
  points: string | null;
  /** The site answers at this address. */
  live: boolean;
  parked: boolean;
};
