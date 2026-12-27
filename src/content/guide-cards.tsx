import type { FeedCard } from "@/components/site/card-feed";
import { GuideArt } from "@/components/site/guide-art";
import { type Guide, kindLabel, readMinutes } from "./guides";

export const guideCard = (g: Guide): FeedCard => ({
  href: `/guides/${g.slug}`,
  group: g.kind,
  label: kindLabel[g.kind],
  meta: `${readMinutes(g.body)} min`,
  title: g.title,
  summary: g.summary,
  art: <GuideArt art={g.art} />,
});
