import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DitherScene } from "@/components/art/dither-scene";
import { ArticlePage } from "@/components/site/article-page";
import { postCard } from "@/content/post-cards";
import { getPost, postDate, postLabel, posts } from "@/content/posts";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPost((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.summary, openGraph: { type: "article", title: p.title, description: p.summary, publishedTime: p.date } };
}

export default async function PostPage({ params }: Props) {
  const p = getPost((await params).slug);
  if (!p) notFound();
  return (
    <ArticlePage
      title={p.title}
      summary={p.summary}
      blocks={p.body}
      back={{ href: "/blog", label: "All posts" }}
      meta={[postLabel[p.kind], <time key="date" dateTime={p.date}>{postDate(p.date)}</time>]}
      art={<DitherScene scene={p.scene} />}
      next={{ title: "More from the blog", cards: posts.filter((x) => x !== p).slice(0, 3).map(postCard) }}
    />
  );
}
