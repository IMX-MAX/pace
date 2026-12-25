import { IconArrowLeft } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/site/article-body";
import { GuideArt } from "@/components/site/guide-art";
import { PageHero } from "@/components/site/page-hero";
import { getResource, kindLabel, resources } from "@/content/resources";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return resources.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).slug);
  return r ? { title: r.title, description: r.summary } : {};
}

export default async function ResourcePage({ params }: Props) {
  const r = getResource((await params).slug);
  if (!r) notFound();
  const more = resources.filter((x) => x.slug !== r.slug).slice(0, 3);

  return (
    <>
      <PageHero
        title={r.title}
        lead={r.summary}
        before={
          <Link href="/resources" className="intro__back">
            <IconArrowLeft className="ti" size={16} aria-hidden />
            All resources
          </Link>
        }
        art={<GuideArt slug={r.slug} />}
      >
        <p className="mono">
          {kindLabel[r.kind]} <i>/</i> {r.minutes} min read
        </p>
      </PageHero>
      <article className="article wrap">
        <ArticleBody blocks={r.body} />
      </article>
      <nav className="more wrap" aria-label="More resources">
        <h2>Keep reading</h2>
        {more.map((m) => (
          <Link key={m.slug} href={`/resources/${m.slug}`}>
            <b>{m.title}</b>
            <span className="mono">{kindLabel[m.kind]}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
