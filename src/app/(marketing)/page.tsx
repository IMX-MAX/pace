import Link from "next/link";
import { FaqList } from "@/components/landing/faq-list";
import { Hero } from "@/components/landing/hero";
import { JobStory } from "@/components/landing/job-story";
import { TileWall } from "@/components/art/tile-wall";
import { PriceCompare } from "@/components/landing/price-compare";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { Features } from "@/components/landing/features";
import { TwoViews } from "@/components/landing/two-views";
import { homeFaq } from "@/content/faq";

export default function HomePage() {
  return (
    <>
      <Hero />
      <JobStory />

      <Features />

      <section className="band band--split" id="sides">
        <div className="wrap">
          <header className="band__head">
            <h2>What you keep private stays private.</h2>
            <p>Receipts, margin and crew notes never reach your client.</p>
          </header>
          <TwoViews />
        </div>
      </section>

      <section className="band" id="pricing">
        <div className="wrap">
          <header className="band__head">
            <h2>One plan for your crew. Clients are always free.</h2>
          </header>
          <PricingTiers light={<TileWall wall="card" />} />
          <p className="band__foot band__foot--row">
            <Link href="/pricing" className="link">
              Compare plans in detail
            </Link>
            <Link href="/demo" className="link">
              Not sure? Book a free demo
            </Link>
          </p>
        </div>
      </section>

      <PriceCompare />

      <section className="band band--split" id="faq">
        <div className="wrap">
          <header className="band__head">
            <h2>Before you send the first link.</h2>
            <p>
              <Link href="/faq" className="link">
                Read every question
              </Link>
            </p>
          </header>
          <FaqList items={homeFaq} />
        </div>
      </section>
    </>
  );
}
