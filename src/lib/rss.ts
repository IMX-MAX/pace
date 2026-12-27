import { siteUrl } from "@/lib/site-url";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Entry = { slug: string; title: string; summary: string; category: string; /** ISO day. */ date?: string };

/** A feed for a section of the site, whose entries sit at `path/slug`. */
export function rss({ path, title, about, entries }: { path: string; title: string; about: string; entries: Entry[] }) {
  const home = `${siteUrl()}${path}`;
  const items = entries
    .map((e) => {
      const url = `${home}/${e.slug}`;
      const when = e.date ? `<pubDate>${new Date(e.date).toUTCString()}</pubDate>` : "";
      return `<item><title>${esc(e.title)}</title><link>${url}</link><guid>${url}</guid><category>${esc(e.category)}</category>${when}<description>${esc(e.summary)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(title)}</title><link>${home}</link><description>${esc(about)}</description><language>en-ca</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
