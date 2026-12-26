import Link from "next/link";
import { CHECKED, PACE, rivals } from "@/content/compare";

/** What three people cost on each tool. The detail is one click away. */
export function PriceCompare() {
  const rows = [...rivals].sort((a, b) => Number(a.price.replace(/\D/g, "") || 9999) - Number(b.price.replace(/\D/g, "") || 9999));
  return (
    <section className="band" id="compare">
      <div className="wrap">
        <header className="band__head">
          <h2>What three people would pay.</h2>
          <p>The same three people on each app, paid yearly. Pace is in Canadian dollars. The others charge in US dollars, so you&apos;d pay the exchange too.</p>
        </header>
        <ul className="rivals">
          <li className="rivals__row" data-us="">
            <b>{PACE.name}</b>
            <span className="rivals__price">{PACE.price}<small>a month</small></span>
            <span>{PACE.basis}</span>
            <Link className="link" href="/compare">See the full comparison</Link>
          </li>
          {rows.map((r) => (
            <li key={r.slug} className="rivals__row">
              <b>{r.name}</b>
              <span className="rivals__price">{r.price}{/\d/.test(r.price) && <small>a month</small>}</span>
              <span>{r.basis}</span>
              <Link className="link" href={`/compare/${r.slug}`}>Pace and {r.name}</Link>
            </li>
          ))}
        </ul>
        <p className="band__foot mono">Prices read in {CHECKED}. Check each company&apos;s site before you decide.</p>
      </div>
    </section>
  );
}
