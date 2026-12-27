import "server-only";
import { MAX_CENTS } from "@/lib/money";

/* Finds a product's name, price and picture in a store page. Stores describe these for search engines in one of two ways:
   a block of JSON-LD, or meta tags. Everything here is text from a stranger, so it's only ever read, trimmed and returned. */

export type Product = { name: string | null; price: number | null; currency: string | null; image: string | null };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", reg: "®", trade: "™", deg: "°", eacute: "é", egrave: "è", agrave: "à", ndash: "–", mdash: "—", rsquo: "’", times: "×" };
const plain = (s: string) =>
  s
    .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, code: string) => {
      if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? all;
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return n > 31 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "";
    })
    .replace(/\s+/g, " ")
    .trim();

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const first = (v: unknown): unknown => (Array.isArray(v) ? v[0] : v);
const word = (v: unknown) => (typeof v === "string" && v.trim() ? plain(v) : null);

/** Dollars from "1,299.00", "1 299,00 $" or 1299. */
function dollars(v: unknown): number | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  let s = String(v).slice(0, 40).replace(/[^\d.,]/g, "");
  s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  const n = Number(s);
  return s && Number.isFinite(n) && n > 0 && n * 100 <= MAX_CENTS ? Math.round(n * 100) / 100 : null;
}

function* blocks(html: string) {
  const open = /<script\b[^>]{0,500}>/gi;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const end = html.indexOf("</script", open.lastIndex);
    if (end === -1) return;
    if (/ld\+json/i.test(m[0])) {
      try {
        yield JSON.parse(html.slice(open.lastIndex, end).trim()) as unknown;
      } catch {
        // Some stores ship broken JSON; the meta tags are still there.
      }
    }
    open.lastIndex = end;
  }
}

function findProduct(root: unknown): Json | null {
  const queue: unknown[] = [root];
  for (let seen = 0; queue.length && seen < 400; seen++) {
    const at = queue.shift();
    if (Array.isArray(at)) queue.push(...at.slice(0, 60));
    else if (isObject(at)) {
      const kinds = [at["@type"]].flat();
      if (kinds.some((k) => k === "Product" || k === "ProductGroup")) return at;
      queue.push(at["@graph"], at.mainEntity, at.itemListElement);
    }
  }
  return null;
}

function offerOf(product: Json): { price: number | null; currency: string | null } {
  const variant = first(product.hasVariant);
  for (const offers of [product.offers, isObject(variant) ? variant.offers : null]) {
    const o = first(offers);
    if (!isObject(o)) continue;
    const spec = first(o.priceSpecification);
    const inner = first(o.offers);
    for (const from of [o, spec, inner]) {
      if (!isObject(from)) continue;
      const price = dollars(from.price ?? from.lowPrice);
      if (price !== null) return { price, currency: word(from.priceCurrency) ?? word(o.priceCurrency) };
    }
  }
  return { price: null, currency: null };
}

function pictureOf(v: unknown): string | null {
  const one = first(v);
  return isObject(one) ? word(first(one.url) ?? one.contentUrl) : word(one);
}

function metaTags(html: string) {
  const out = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]{0,3000}>/gi)) {
    const read = (name: string) => {
      const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
      return m ? (m[1] ?? m[2]) : null;
    };
    const key = (read("property") ?? read("name") ?? read("itemprop"))?.toLowerCase();
    const value = read("content");
    if (key && value && !out.has(key)) out.set(key, plain(value));
  }
  return out;
}

export function readProduct(html: string): Product {
  let name: string | null = null;
  let image: string | null = null;
  let offer: ReturnType<typeof offerOf> = { price: null, currency: null };
  for (const block of blocks(html)) {
    const p = findProduct(block);
    if (!p) continue;
    name = word(p.name);
    image = pictureOf(p.image);
    offer = offerOf(p);
    break;
  }
  const meta = metaTags(html);
  const title = meta.get("og:title") ?? meta.get("twitter:title") ?? plain(/<title[^>]{0,200}>([^<]{1,400})/i.exec(html)?.[1] ?? "");
  // Page titles usually end in the store's own name: "Zellige tile | Tile Shop".
  name ??= title.split(/\s[|–—]\s/)[0].trim() || null;
  image ??= meta.get("og:image:secure_url") ?? meta.get("og:image") ?? meta.get("twitter:image") ?? null;
  if (offer.price === null) offer = { price: dollars(meta.get("product:price:amount") ?? meta.get("og:price:amount") ?? meta.get("price")), currency: meta.get("product:price:currency") ?? meta.get("og:price:currency") ?? meta.get("pricecurrency") ?? null };
  return { name: name ? name.slice(0, 80).trim() : null, price: offer.price, currency: offer.currency?.toUpperCase() ?? null, image };
}

/** What a file really is, from its first bytes. What a site or browser says it is can't be trusted. */
export function pictureType(b: Buffer): string | null {
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.readUInt32BE(0) === 0x89504e47) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("latin1", 4, 12) === "ftypavif") return "image/avif";
  return null;
}
