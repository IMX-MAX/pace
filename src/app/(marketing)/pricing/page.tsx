import { IconCheck, IconMinus } from "@tabler/icons-react";
import type { Metadata } from "next";
import { FaqList } from "@/components/landing/faq-list";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { SectionHead } from "@/components/landing/section-head";
import { PageHero } from "@/components/site/page-hero";
import { faqGroups } from "@/content/faq";
import { comparison } from "@/content/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Starter is $49.99 a month, or $40 a month billed annually, for a crew of three. Clients are always free.",
};

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <IconCheck className="ti cmpt__yes" size={16} aria-label="Included" />;
  if (v === false) return <IconMinus className="ti cmpt__no" size={16} aria-label="Not included" />;
  return <span>{v}</span>;
}

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Simple pricing. Clients are always free." lead="One plan for small crews, and a custom plan for builders running many. Every plan includes unlimited jobs and client links." />
      <section className="lsec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <PricingTiers />
        </div>
      </section>
      <section className="pagesec">
        <div className="wrap">
          <SectionHead label="Compare" title="Everything in each plan." />
          <div className="cmpt card" data-reveal>
            <div className="cmpt__head">
              <span />
              <b>Starter</b>
              <b>Enterprise</b>
            </div>
            {comparison.map((g) => (
              <div key={g.group} className="cmpt__group">
                <div className="cmpt__label">{g.group}</div>
                {g.rows.map((r) => (
                  <div key={r.feature} className="cmpt__row">
                    <span>{r.feature}</span>
                    <Cell v={r.starter} />
                    <Cell v={r.enterprise} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="pagesec">
        <div className="wrap">
          <SectionHead label="Billing questions" title="Before you pick a plan." />
          <FaqList items={[...faqGroups[3].items, faqGroups[0].items[3]]} />
        </div>
      </section>
    </>
  );
}
