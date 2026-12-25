import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DitherScene } from "@/components/art/dither-scene";
import { ArticleBody } from "@/components/site/article-body";
import { PageHero } from "@/components/site/page-hero";
import { getPost, postDate, postLabel, posts } from "@/content/posts";
import { IconArrowLeft } from "@/lib/icons";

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
  const more = posts.filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <>
      <PageHero
        title={p.title}
        lead={p.summary}
        before={
          <Link href="/blog" className="intro__back">
            <IconArrowLeft className="ti" size={16} aria-hidden />
            All posts
          </Link>
        }
        art={<DitherScene scene={p.scene} />}
      >
        <p className="mono">
          {postLabel[p.kind]} <i>/</i> <time dateTime={p.date}>{postDate(p.date)}</time>
        </p>
      </PageHero>
      <article className="article wrap">
        <ArticleBody blocks={p.body} />
      </article>
      <nav className="more wrap" aria-label="More posts">
        <h2>More from the blog</h2>
        {more.map((m) => (
          <Link key={m.slug} href={`/blog/${m.slug}`}>
            <b>{m.title}</b>
            <span className="mono">{postLabel[m.kind]}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
