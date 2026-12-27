"use server";

import { limit } from "@/server/limit";
import { pictureType, readProduct } from "@/server/product-page";
import { fetchPublic, publicUrl } from "@/server/public-fetch";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { memberForAction } from "@/server/session";

export type ProductGuess = { url: string; store: string; name: string | null; price: string | null; picture: string | null; missing: string[] };

const PAGE = 3 * 1024 * 1024;
const PICTURE = 2.5 * 1024 * 1024;

/** Opens a product link and reads its name, price and picture, for the contractor to check. Nothing is saved here. */
export async function lookUpProduct(link: string): Promise<ActionResult<ProductGuess>> {
  return attempt("lookUpProduct", async () => {
    const { org } = await memberForAction();
    const url = publicUrl(String(link ?? "").slice(0, 2100));
    if (!url) throw new UserError("That doesn't look like a store link. Copy it from your browser's address bar.");
    limit(`product:${org.id}`, 40, 10);
    const store = url.hostname.replace(/^www\./, "");
    const blocked = new UserError(`${store} wouldn't let us read that page. Fill it in by hand and add a photo.`);
    const page = await fetchPublic(url, { accept: "text/html,application/xhtml+xml", most: PAGE, ms: 9000, cut: true }).catch(() => null);
    if (!page || !/html/i.test(page.type)) throw blocked;
    const charset = /charset=["']?([\w-]+)/i.exec(page.type)?.[1] ?? /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(page.body.toString("latin1", 0, 2048))?.[1] ?? "utf-8";
    let html: string;
    try {
      html = new TextDecoder(charset).decode(page.body);
    } catch {
      html = page.body.toString("utf8");
    }
    const found = readProduct(html);
    // A page that is only a robot check has a title but nothing for sale.
    if (!found.name || (found.price === null && !found.image)) throw blocked;
    const at = found.image ? publicUrl(found.image, page.url) : null;
    const shot = at ? await fetchPublic(at, { accept: "image/avif,image/webp,image/png,image/jpeg", most: PICTURE, ms: 7000 }).catch(() => null) : null;
    const type = shot ? pictureType(shot.body) : null;
    const canadian = !found.currency || found.currency === "CAD";
    const price = canadian && found.price !== null ? found.price.toFixed(2).replace(/\.00$/, "") : null;
    return {
      url: url.href,
      store,
      name: found.name,
      price,
      picture: shot && type ? `data:${type};base64,${shot.body.toString("base64")}` : null,
      missing: [...(price ? [] : [canadian ? "the price" : `the price, which is in ${found.currency!.slice(0, 3)}`]), ...(type ? [] : ["a photo"])],
    };
  });
}
