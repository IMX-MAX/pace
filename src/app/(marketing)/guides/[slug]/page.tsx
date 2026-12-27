import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticlePage } from "@/components/site/article-page";
import { GuideArt } from "@/components/site/guide-art";
import { guideCard } from "@/content/guide-cards";
import { getGuide, guides, kindLabel, readMinutes } from "@/content/guides";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug);
  return g ? { title: g.title, description: g.summary } : {};
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  // Three to read next: the same kind first, then whatever follows in the list.
  const at = guides.indexOf(g);
  const rest = [...guides.slice(at + 1), ...guides.slice(0, at)];
  const next = [...rest.filter((x) => x.kind === g.kind).slice(0, 2), ...rest.filter((x) => x.kind !== g.kind)].slice(0, 3);

  return (
    <ArticlePage
      title={g.title}
      summary={g.summary}
      blocks={g.body}
      back={{ href: "/guides", label: "All guides" }}
      meta={[kindLabel[g.kind], `${readMinutes(g.body)} min read`]}
      art={<GuideArt art={g.art} />}
      next={{ title: "Keep reading", cards: next.map(guideCard) }}
    />
  );
}
