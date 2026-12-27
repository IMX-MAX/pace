import "server-only";
import { lookup } from "node:dns/promises";
import type { IncomingMessage } from "node:http";
import { request } from "node:https";
import { BlockList, isIP, isIPv4 } from "node:net";
import type { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

/* Reads a page or picture from an address a person typed in. The address could point at our own network, so every hop
   is looked up first, refused unless every answer is on the public internet, and then connected to by that same answer. */

const closed = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]] as const) closed.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) closed.addSubnet(net, bits, "ipv6");
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");

/** True only for addresses anyone on the internet could reach. */
export function isPublicAddress(ip: string) {
  if (isIPv4(ip)) return !closed.check(ip, "ipv4");
  return isIP(ip) === 6 && global6.check(ip, "ipv6") && !closed.check(ip, "ipv6");
}

export class FetchRefused extends Error {}

/** A web address we're willing to keep and open: a normal https page on a named site. */
export function publicUrl(input: string, base?: URL): URL | null {
  let url: URL;
  try {
    url = new URL(input.trim(), base);
  } catch {
    return null;
  }
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.href.length > 2000) return null;
  const host = url.hostname.replace(/\.$/, "");
  if (host.startsWith("[") || isIP(host) || !/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/i.test(host)) return null;
  url.hash = "";
  return url;
}

async function open(url: URL, accept: string, signal: AbortSignal): Promise<IncomingMessage> {
  const found = await lookup(url.hostname, { all: true }).catch(() => []);
  if (!found.length) throw new FetchRefused("not found");
  if (!found.every((a) => isPublicAddress(a.address))) throw new FetchRefused("private address");
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        agent: false,
        signal,
        // The connection uses the addresses just checked, so the name can't answer differently the second time.
        lookup: (_host, opts, done) => (opts.all ? (done as unknown as (e: null, a: typeof found) => void)(null, found) : done(null, found[0].address, found[0].family)),
        headers: { Accept: accept, "Accept-Encoding": "gzip, br, deflate", "Accept-Language": "en-CA,en;q=0.9", "User-Agent": "Mozilla/5.0 (compatible; PaceLinkReader/1.0)" },
      },
      resolve,
    );
    req.on("error", reject);
    req.end();
  });
}

function unpacked(res: IncomingMessage): Readable {
  const how = res.headers["content-encoding"]?.toLowerCase();
  const unpack = how === "gzip" ? createGunzip() : how === "br" ? createBrotliDecompress() : how === "deflate" ? createInflate() : null;
  if (!unpack) return res;
  res.on("error", (e: Error) => unpack.destroy(e));
  return res.pipe(unpack);
}

/** Reads up to `most` bytes after unpacking. `cut` keeps the first part of something longer instead of refusing it. */
export async function fetchPublic(start: URL, { accept, most, ms, cut = false }: { accept: string; most: number; ms: number; cut?: boolean }) {
  const signal = AbortSignal.timeout(ms);
  let url = start;
  for (let hop = 0; hop < 5; hop++) {
    const res = await open(url, accept, signal);
    const code = res.statusCode ?? 0;
    if (code >= 300 && code < 400 && res.headers.location) {
      res.destroy();
      const next = publicUrl(res.headers.location, url);
      if (!next) throw new FetchRefused("bad redirect");
      url = next;
      continue;
    }
    if (code !== 200) {
      res.destroy();
      throw new FetchRefused(`status ${code}`);
    }
    const parts: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of unpacked(res)) {
        const left = most - size;
        if (chunk.length > left) {
          if (!cut) throw new FetchRefused("too big");
          parts.push(chunk.subarray(0, left));
          break;
        }
        parts.push(chunk);
        size += chunk.length;
      }
    } finally {
      res.destroy();
    }
    return { url, type: res.headers["content-type"] ?? "", body: Buffer.concat(parts) };
  }
  throw new FetchRefused("too many redirects");
}
