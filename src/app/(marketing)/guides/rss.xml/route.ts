import { guides, kindLabel } from "@/content/guides";
import { rss } from "@/lib/rss";

export const GET = () =>
  rss({
    path: "/guides",
    title: "Pace guides",
    about: "Free guides, templates and checklists for renovation contractors.",
    entries: guides.map((g) => ({ ...g, category: kindLabel[g.kind] })),
  });
