import type { Metadata } from "next";
import Link from "next/link";
import { DitherScene } from "@/components/art/dither-scene";
import { CompareMark } from "@/components/site/compare-mark";
import { PageHero } from "@/components/site/page-hero";
import { CHECKED, FEATURES, PACE, rivals } from "@/content/compare";

export const metadata: Metadata = {
  title: "Compare",
  description: "Pace next to Buildertrend, JobTread, Contractor Foreman, Houzz Pro and Jobber: what a crew of three pays, and what each one does.",
};

export default function ComparePage() {
  return (
    <>
      <PageHero title="Pace, next to the others." lead="What a crew of three pays, and what each app does. We mark what we don't have yet, and what we couldn't confirm about them." art={<DitherScene scene="street" />} />
      <section className="band">
        <div className="wrap">
          <div className="grid-scroll" tabIndex={0} role="region" aria-label="Comparison table">
            <table className="matrix matrix--wide">
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Feature</span></th>
                  <th scope="col">Pace</th>
                  {rivals.map((r) => <th key={r.slug} scope="col"><Link href={`/compare/${r.slug}`}>{r.name}</Link></th>)}
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Three people, a month</th><td><b>{PACE.price}</b></td>{rivals.map((r) => <td key={r.slug}>{r.price}</td>)}</tr>
                <tr><th scope="row">People</th><td>{PACE.users}</td>{rivals.map((r) => <td key={r.slug}>{r.users}</td>)}</tr>
                {FEATURES.map((f) => (
                  <tr key={f.key}>
                    <th scope="row">{f.label}</th>
                    <td><CompareMark v={f.pace} /></td>
                    {rivals.map((r) => <td key={r.slug}><CompareMark v={r.marks[f.key]} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="band__foot mono">Prices are for paying yearly. Taken from each company&apos;s own pages in {CHECKED}. &ldquo;Not confirmed&rdquo; means we couldn&apos;t find it there, not that it&apos;s missing.</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <header className="band__head">
            <h2>Which one is right for you?</h2>
            <p>When to pick them, and when to pick us.</p>
          </header>
          <ul className="rivals">
            {rivals.map((r) => (
              <li key={r.slug} className="rivals__row rivals__row--text">
                <b>{r.name}</b>
                <span>{r.summary}</span>
                <Link className="link" href={`/compare/${r.slug}`}>Pace and {r.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
