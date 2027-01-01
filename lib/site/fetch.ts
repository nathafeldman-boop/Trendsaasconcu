import "server-only";
import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";

// Reads a public page whose address a member typed. Never an address inside
// our own network: the name is resolved here and the connection goes to that
// checked address, at every redirect, so it can't change in between.

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net, bits, "ipv4");

/** Only ordinary public addresses; for IPv6, the global range without its transition blocks. */
export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  return family === 6 && /^[23]/i.test(address) && !/^(2001:0{0,4}:|2001:db8|2002:)/i.test(address);
}

const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { all: true }, (error, addresses) => {
    const ok = error ? [] : addresses.filter((a) => isPublicAddress(a.address));
    if (!ok.length || ok.length !== addresses.length) return callback(error ?? new Error("private address"), "", 4);
    // Node asks for the whole list or one address, depending on the version.
    if (options.all) callback(null, ok);
    else callback(null, ok[0].address, ok[0].family);
  });
};

export function publicUrl(raw: string): URL | null {
  try {
    const url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    const host = url.hostname;
    if (url.username || url.password || url.port) return null;
    if (isIP(host.replace(/^\[|\]$/g, "")) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(host)) return null;
    if (/\.(internal|local|localhost|test|example|invalid|onion)$/i.test(host)) return null;
    return url;
  } catch {
    return null;
  }
}

export type Fetched = { url: string; status: number; headers: http.IncomingHttpHeaders; body: string; ms: number };

const AGENT = "Mozilla/5.0 (compatible; SaaSFounderBot/1.0; +https://www.saasfounder.eu)";

function once(url: URL, maxBytes: number, timeoutMs: number): Promise<Omit<Fetched, "url" | "ms">> {
  return new Promise((resolve, reject) => {
    const request = (url.protocol === "https:" ? https : http).get(
      url,
      { lookup: safeLookup, headers: { "user-agent": AGENT, accept: "text/html,*/*;q=0.8", "accept-encoding": "gzip, br", "accept-language": "fr,en;q=0.8" } },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        const done = () => {
          clearTimeout(timer);
          const raw = Buffer.concat(chunks);
          const limit = { maxOutputLength: 8_000_000 };
          try {
            const encoding = res.headers["content-encoding"];
            const body = encoding === "gzip" ? gunzipSync(raw, limit) : encoding === "br" ? brotliDecompressSync(raw, limit) : encoding === "deflate" ? inflateSync(raw, limit) : raw;
            resolve({ status: res.statusCode ?? 0, headers: res.headers, body: body.toString("utf8") });
          } catch (error) {
            reject(error);
          }
        };
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) return request.destroy(new Error("too large"));
          chunks.push(chunk);
        });
        res.on("end", done);
        res.on("error", reject);
      }
    );
    const timer = setTimeout(() => request.destroy(new Error("timeout")), timeoutMs);
    request.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

/** Follows up to 4 redirects, each one checked like the first. */
export async function fetchPublic(raw: string, { maxBytes = 2_000_000, timeoutMs = 8000 } = {}): Promise<Fetched> {
  let url = publicUrl(raw);
  const started = Date.now();
  for (let hop = 0; hop < 5 && url; hop++) {
    const res = await once(url, maxBytes, Math.max(1000, timeoutMs - (Date.now() - started)));
    const location = res.status >= 300 && res.status < 400 ? res.headers.location : undefined;
    if (!location) return { ...res, url: url.toString(), ms: Date.now() - started };
    url = publicUrl(new URL(location, url).toString());
  }
  throw new Error("unreachable");
}
