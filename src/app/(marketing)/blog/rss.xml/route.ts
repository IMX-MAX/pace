import { postLabel, posts } from "@/content/posts";
import { siteUrl } from "@/lib/site-url";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const base = siteUrl();
  const items = posts
    .map((p) => {
      const url = `${base}/blog/${p.slug}`;
      return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid><category>${postLabel[p.kind]}</category><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Pace blog</title><link>${base}/blog</link><description>What's new in Pace, and how to use it on a real job.</description><language>en-ca</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
