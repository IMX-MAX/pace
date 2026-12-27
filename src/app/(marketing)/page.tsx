import Link from "next/link";
import { FaqList } from "@/components/landing/faq-list";
import { Hero } from "@/components/landing/hero";
import { JobStory } from "@/components/landing/job-story";
import { TileWall } from "@/components/art/tile-wall";
import { PriceCompare } from "@/components/landing/price-compare";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { Features } from "@/components/landing/features";
import { TwoViews } from "@/components/landing/two-views";
import { GuideCard } from "@/components/site/card-feed";
import { homeFaq } from "@/content/faq";
import { guideCard } from "@/content/guide-cards";
import { getGuide, guides } from "@/content/guides";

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
            <p>Your client never sees your receipts, your profit or your crew notes.</p>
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
              See everything that&apos;s included
            </Link>
            <Link href="/demo" className="link">
              Not sure? Book a free demo
            </Link>
          </p>
        </div>
      </section>

      <PriceCompare />

      <section className="band" id="guides">
        <div className="wrap">
          <header className="band__head band__head--row">
            <h2>Free guides for the parts nobody teaches.</h2>
            <Link href="/guides" className="link">
              See all {guides.length} guides
            </Link>
          </header>
          <div className="listing__grid">
            {["know-if-a-job-made-money", "plan-a-kitchen-schedule", "deposit-and-payment-schedule-template"].map((slug) => (
              <GuideCard key={slug} card={guideCard(getGuide(slug)!)} />
            ))}
          </div>
        </div>
      </section>

      <section className="band band--split" id="faq">
        <div className="wrap">
          <header className="band__head">
            <h2>Common questions.</h2>
            <p>
              <Link href="/faq" className="link">
                See all questions
              </Link>
            </p>
          </header>
          <FaqList items={homeFaq} />
        </div>
      </section>
    </>
  );
}
