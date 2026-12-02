import { IconArrowLeft } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceCard } from "@/components/site/resource-card";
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
      <article className="article wrap">
        <Link href="/resources" className="article__back">
          <IconArrowLeft className="ti" size={16} aria-hidden />
          All resources
        </Link>
        <span className="eyebrow">{kindLabel[r.kind]} · {r.minutes} min read</span>
        <h1>{r.title}</h1>
        <p className="article__lead">{r.summary}</p>
        <div className="prose">
          {r.body.map((b, i) =>
            b.h ? <h2 key={i}>{b.h}</h2> : b.list ? (
              <ul key={i}>{b.list.map((li) => <li key={li}>{li}</li>)}</ul>
            ) : (
              <p key={i}>{b.p}</p>
            ),
          )}
        </div>
      </article>
      <section className="pagesec">
        <div className="wrap">
          <div className="pagesec__head"><h2>Keep reading</h2></div>
          <div className="rgrid">
            {more.map((m, i) => <ResourceCard key={m.slug} r={m} delay={i} />)}
          </div>
        </div>
      </section>
    </>
  );
}
