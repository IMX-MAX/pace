import Link from "next/link";
import type { Block } from "@/content/guides";
import { IconArrowLeft } from "@/lib/icons";
import { ArticleBody, headingId } from "./article-body";
import { type FeedCard, GuideCard } from "./card-feed";
import { OnThisPage } from "./on-this-page";

type ArticlePageProps = {
  title: string;
  summary: string;
  blocks: Block[];
  back: { href: string; label: string };
  /** The kind of article, then how long or when. */
  meta: React.ReactNode[];
  art: React.ReactNode;
  next: { title: string; cards: FeedCard[] };
};

/** One guide or post: its opening on a rule, the headings down the side, and the words. */
export function ArticlePage({ title, summary, blocks, back, meta, art, next }: ArticlePageProps) {
  const headings = blocks.flatMap((b) => (b.h ? [{ id: headingId(b.h), label: b.h }] : []));
  return (
    <>
      <header className="opener">
        <div className="wrap">
          <div className="opener__text">
            <Link href={back.href} className="intro__back">
              <IconArrowLeft className="ti" size={16} aria-hidden />
              {back.label}
            </Link>
            <h1>{title}</h1>
            <p>{summary}</p>
            <p className="mono">
              {meta.map((m, i) => (
                <span key={i}>{m}</span>
              ))}
            </p>
          </div>
          <div className="opener__art">{art}</div>
        </div>
      </header>
      <article className="article wrap">
        <OnThisPage headings={headings} />
        <ArticleBody blocks={blocks} />
      </article>
      <section className="more wrap">
        <h2>{next.title}</h2>
        <div className="listing__grid">
          {next.cards.map((c) => (
            <GuideCard key={c.href} card={c} />
          ))}
        </div>
      </section>
    </>
  );
}
