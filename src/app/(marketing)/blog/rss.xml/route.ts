import { postLabel, posts } from "@/content/posts";
import { rss } from "@/lib/rss";

export const GET = () =>
  rss({
    path: "/blog",
    title: "Pace blog",
    about: "What's new in Pace, and how to use it on a real job.",
    entries: posts.map((p) => ({ ...p, category: postLabel[p.kind] })),
  });
