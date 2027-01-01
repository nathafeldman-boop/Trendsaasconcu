import "server-only";
import { Resolver } from "node:dns/promises";
import { fetchPublic } from "@/lib/site/fetch";
import type { DnsResult } from "@/lib/site/types";

const quiet = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[]);

const KNOWN: [RegExp, string][] = [
  [/netlify/i, "Netlify"],
  [/^75\.2\.60\.5$|^99\.83\.190\.102$/, "Netlify"],
  [/vercel/i, "Vercel"],
  [/^76\.76\.21\./, "Vercel"],
  [/lovable/i, "Lovable"],
  [/replit/i, "Replit"],
];

/** What the internet sees of a domain right now. */
export async function readDns(domain: string): Promise<DnsResult> {
  const dns = new Resolver({ timeout: 2500, tries: 2 });
  const [a, cname, wwwA, nameservers, page] = await Promise.all([
    quiet(dns.resolve4(domain)),
    quiet(dns.resolveCname(`www.${domain}`)),
    quiet(dns.resolve4(`www.${domain}`)),
    quiet(dns.resolveNs(domain)),
    fetchPublic(`https://${domain}`, { timeoutMs: 7000 }).catch(() => null),
  ]);
  const www = cname.length ? cname : wwwA;
  const points = KNOWN.find(([pattern]) => [...a, ...cname].some((v) => pattern.test(v)))?.[1] ?? null;
  return {
    domain,
    apex: a,
    www,
    nameservers: nameservers.slice(0, 4),
    points,
    live: Boolean(page && page.status < 400),
    parked: Boolean(page && /domain (is )?parked|domaine (est )?(réservé|en construction)|parked (domain|free)|this domain is for sale/i.test(page.body.slice(0, 200_000))),
  };
}
