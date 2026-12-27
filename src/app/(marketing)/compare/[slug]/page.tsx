import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DitherScene } from "@/components/art/dither-scene";
import { CompareMark } from "@/components/site/compare-mark";
import { PageHero } from "@/components/site/page-hero";
import { IconArrowLeft } from "@/lib/icons";
import { CHECKED, FEATURES, getRival, PACE, rivals } from "@/content/compare";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => rivals.map((r) => ({ slug: r.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getRival((await params).slug);
  return r ? { title: `Pace and ${r.name}`, description: `What a crew of three pays on Pace and on ${r.name}, what each one does, and when to pick which.` } : {};
}

export default async function RivalPage({ params }: Props) {
  const r = getRival((await params).slug);
  if (!r) notFound();
  return (
    <>
      <PageHero title={`Pace and ${r.name}`} lead={r.summary} before={<Link className="intro__back" href="/compare"><IconArrowLeft className="ti" size={16} aria-hidden />All comparisons</Link>} art={<DitherScene scene="site" />}>
        <Link className="action" href="/sign-up">Start a project</Link>
        <Link className="action action--quiet" href="/demo">Book a demo</Link>
      </PageHero>
      <section className="band">
        <div className="wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Feature</span></th>
                <th scope="col">Pace</th>
                <th scope="col">{r.name}</th>
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Three people, a month</th><td><b>{PACE.price}</b></td><td>{r.price}</td></tr>
              <tr><th scope="row">How that adds up</th><td>{PACE.basis}</td><td>{r.basis}</td></tr>
              <tr><th scope="row">People</th><td>{PACE.users}</td><td>{r.users}</td></tr>
              {FEATURES.map((f) => (
                <tr key={f.key}>
                  <th scope="row">{f.label}</th>
                  <td><CompareMark v={f.pace} /></td>
                  <td><CompareMark v={r.marks[f.key]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="band">
        <div className="wrap versus">
          <div>
            <h2>Pick {r.name} when</h2>
            <ul>{r.theirs.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <h2>Pick Pace when</h2>
            <ul>{r.ours.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap sources">
          <h2>Where this comes from</h2>
          <p>Checked in {CHECKED}. Prices are for paying yearly. &ldquo;Not confirmed&rdquo; means we couldn&apos;t find it on their pages. {r.name} is a trademark of its owner and isn&apos;t affiliated with Pace.</p>
          <ul>{r.sources.map((s) => <li key={s.href}><a className="link" href={s.href} target="_blank" rel="noreferrer nofollow">{s.label}</a></li>)}</ul>
        </div>
      </section>
    </>
  );
}
