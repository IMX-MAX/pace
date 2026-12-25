import type { Metadata } from "next";
import Link from "next/link";
import { DitherScene } from "@/components/art/dither-scene";
import { CardFeed } from "@/components/site/card-feed";
import { PageHero } from "@/components/site/page-hero";
import { postDate, postLabel, posts } from "@/content/posts";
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
        title="Notes from the job file."
        lead="What's new in Pace, and how to use it on a real job."
        before={
          <Link href={`/blog/${pinned.slug}`} className="pinned">
            <span className="mono">Pinned</span>
            {pinned.title}
            <IconArrowRight className="ti" size={16} aria-hidden />
          </Link>
        }
        art={
          <div className="stackart" aria-hidden>
            <i />
            <i />
            <div>
              <DitherScene scene="street" />
            </div>
          </div>
        }
      />
      <CardFeed
        label="Show posts"
        filters={[
          { value: "announcement", label: "Announcements" },
          { value: "tutorial", label: "Tutorials" },
        ]}
        aside={
          <a className="mono listing__rss" href="/blog/rss.xml">
            RSS
          </a>
        }
        cards={posts.map((p, i) => ({
          href: `/blog/${p.slug}`,
          group: p.kind,
          label: postLabel[p.kind],
          meta: postDate(p.date),
          title: p.title,
          summary: p.summary,
          pinned: i === 0,
          art: <DitherScene scene={p.scene} />,
        }))}
      />
    </>
  );
}
