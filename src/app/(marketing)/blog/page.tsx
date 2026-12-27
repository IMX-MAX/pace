import type { Metadata } from "next";
import Link from "next/link";
import { DitherScene } from "@/components/art/dither-scene";
import { CardFeed } from "@/components/site/card-feed";
import { PageHero } from "@/components/site/page-hero";
import { StackArt } from "@/components/site/stack-art";
import { postCard } from "@/content/post-cards";
import { posts } from "@/content/posts";
import { IconArrowRight } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Blog",
  description: "What's new in Pace, and how to use it on a real job.",
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogPage() {
  const pinned = posts[0];
  return (
    <>
      <PageHero
        title="News and tips."
        lead="What's new in Pace, and how to use it on a real job."
        before={
          <Link href={`/blog/${pinned.slug}`} className="pinned">
            <span className="mono">Pinned</span>
            {pinned.title}
            <IconArrowRight className="ti" size={16} aria-hidden />
          </Link>
        }
        art={
          <StackArt>
            <DitherScene scene="street" />
          </StackArt>
        }
      />
      <CardFeed
        label="Show posts"
        rss="/blog/rss.xml"
        filters={[
          { value: "announcement", label: "Announcements" },
          { value: "tutorial", label: "Tutorials" },
        ]}
        cards={posts.map((p, i) => ({ ...postCard(p), pinned: i === 0 }))}
      />
    </>
  );
}
