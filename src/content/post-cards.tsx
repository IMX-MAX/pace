import { DitherScene } from "@/components/art/dither-scene";
import type { FeedCard } from "@/components/site/card-feed";
import { type Post, postDate, postLabel } from "./posts";

export const postCard = (p: Post): FeedCard => ({
  href: `/blog/${p.slug}`,
  group: p.kind,
  label: postLabel[p.kind],
  meta: postDate(p.date),
  title: p.title,
  summary: p.summary,
  art: <DitherScene scene={p.scene} />,
});
