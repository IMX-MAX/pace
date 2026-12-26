import type { Metadata } from "next";
import { FaqList } from "@/components/landing/faq-list";
import { TileWall } from "@/components/art/tile-wall";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { PriceCompare } from "@/components/landing/price-compare";
import { PageHero } from "@/components/site/page-hero";
import { faqGroups } from "@/content/faq";
import { billingFacts, comparison } from "@/content/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "The Pace plan is $60 CAD a month, or $50 CAD a month billed annually, for a crew of three. Clients are always free.",
};

function Cell({ v }: { v: string | boolean }) {
  if (typeof v === "string") return <td>{v}</td>;
  return (
    <td>
      <i className="matrix__mark" data-yes={v || undefined} aria-hidden />
      <span className="sr-only">{v ? "Included" : "Not included"}</span>
    </td>
  );
}

/* Twelve months at each price. Annual costs the same as ten. */
function YearCard() {
  const years = [
    { label: "Billed monthly", sum: "$60 × 12", total: "$720", paid: 12 },
    { label: "Billed annually", sum: "Two months less", total: "$600", paid: 10 },
  ];
  const rows = [
    ["Three people on your crew", "Included"],
    ["Every active job", "Included"],
    ["Every client link", "Included"],
    ["Photos, receipts and exports", "Included"],
  ];
  return (
    <div className="year">
      <header>
        <h3>One year of Pace</h3>
        <span className="mono">Crew of 3</span>
      </header>
      <div className="year__pair">
        {years.map((y) => (
          <div key={y.label}>
            <p>
              <span>{y.label}</span>
              <b>{y.total}</b>
            </p>
            <div className="year__bar" aria-hidden>
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} data-paid={i < y.paid || undefined} />
              ))}
            </div>
            <small>{y.sum}</small>
          </div>
        ))}
      </div>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function PricingPage() {
  return (
    <>
      <PageHero title="Simple pricing. Clients are always free." lead="One plan for small crews, and a custom plan for builders running many. Every plan includes unlimited jobs and client links. Prices are in Canadian dollars." />
      <div className="wrap tiers-page">
        <PricingTiers light={<TileWall wall="card" />} />
      </div>

      <section className="band">
        <div className="wrap">
          <header className="band__head">
            <h2>Compare the plans.</h2>
            <p>The plan names stay in view while you read down.</p>
          </header>
          <table className="matrix">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col">Pace</th>
                <th scope="col">Enterprise</th>
              </tr>
            </thead>
            {comparison.map((g) => (
              <tbody key={g.group}>
                <tr className="matrix__group">
                  <th scope="rowgroup" colSpan={3}>
                    {g.group}
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.feature}>
                    <th scope="row">{r.feature}</th>
                    <Cell v={r.starter} />
                    <Cell v={r.enterprise} />
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <PriceCompare />

      <section className="band">
        <div className="wrap billing">
          <div>
            <h2>How billing works.</h2>
            <dl className="billing__facts">
              {billingFacts.map((f) => (
                <div key={f.title}>
                  <dt>{f.title}</dt>
                  <dd>{f.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <YearCard />
        </div>
      </section>

      <section className="band band--split">
        <div className="wrap">
          <header className="band__head">
            <h2>Pricing, answered.</h2>
          </header>
          <FaqList items={[...faqGroups[3].items, faqGroups[0].items[3], faqGroups[2].items[2]]} openFirst={false} />
        </div>
      </section>
    </>
  );
}
