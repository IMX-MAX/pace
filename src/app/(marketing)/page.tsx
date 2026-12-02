import Link from "next/link";
import { BillCompare } from "@/components/landing/bill-compare";
import { BothSides, Stats, Testimonial } from "@/components/landing/both-sides";
import { BuildScrub } from "@/components/landing/build-scrub";
import { ChangeDemo } from "@/components/landing/change-demo";
import { FaqList } from "@/components/landing/faq-list";
import { Hero } from "@/components/landing/hero";
import { Marquee } from "@/components/landing/marquee";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { QuoteBuilder } from "@/components/landing/quote-builder";
import { SectionHead } from "@/components/landing/section-head";
import { homeFaq } from "@/content/faq";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Marquee />

      <section className="lsec" id="quote">
        <div className="wrap">
          <SectionHead step={1} label="The quote" title="Build the quote. Watch it add up.">
            <p>Toggle the add-ons a client is weighing. The total, finish date and payment schedule update as you go, exactly as your client will see them.</p>
          </SectionHead>
          <QuoteBuilder />
        </div>
      </section>

      <BuildScrub />

      <section className="lsec" id="change">
        <div className="wrap">
          <SectionHead step={3} label="The change" title="Two extra outlets? Send it, don't text it.">
            <p>Every change shows the work, the price difference and the schedule effect. Your client approves in one tap and the agreed total updates on both sides.</p>
          </SectionHead>
          <ChangeDemo />
        </div>
      </section>

      <section className="lsec lsec--tight" id="bill">
        <div className="wrap">
          <SectionHead step={4} label="The bill" title="Drag from the quote to the final bill.">
            <p>Every line on the invoice traces back to the original quote or an approved change, with the date it was agreed.</p>
          </SectionHead>
          <BillCompare />
        </div>
      </section>

      <section className="lsec lsec--tight" id="sides">
        <div className="wrap">
          <SectionHead label="Built for both sides" title="What you keep private stays private.">
            <p>Contractors get a real back office. Clients get one calm page they can open from any phone.</p>
          </SectionHead>
          <BothSides />
          <Stats />
        </div>
      </section>

      <section className="lsec" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <Testimonial />
        </div>
      </section>

      <section className="lsec" id="pricing">
        <div className="wrap">
          <SectionHead center label="Pricing" title="One plan for your crew. Clients are always free.">
            <p>Clients never pay and never sign up. Every plan includes unlimited jobs and client links.</p>
          </SectionHead>
          <PricingTiers />
          <p className="t-caption muted" style={{ textAlign: "center", marginTop: 18 }}>
            <Link href="/pricing" className="textlink">Compare plans in detail</Link>
          </p>
        </div>
      </section>

      <section className="lsec" id="faq" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <SectionHead label="FAQ" title="Questions, answered." />
          <FaqList items={homeFaq} />
          <p className="t-caption muted" style={{ marginTop: 18 }}>
            <Link href="/faq" className="textlink">See all questions</Link>
          </p>
        </div>
      </section>
    </>
  );
}
