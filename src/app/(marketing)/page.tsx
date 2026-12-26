import Link from "next/link";
import { FaqList } from "@/components/landing/faq-list";
import { Hero } from "@/components/landing/hero";
import { JobStory } from "@/components/landing/job-story";
import { TileWall } from "@/components/art/tile-wall";
import { PriceCompare } from "@/components/landing/price-compare";
import { PricingTiers } from "@/components/landing/pricing-tiers";
import { SampleJob } from "@/components/landing/sample-job";
import { TwoViews } from "@/components/landing/two-views";
import { homeFaq } from "@/content/faq";

export default function HomePage() {
  return (
    <>
      <Hero />
      <JobStory />

      <section className="band" id="sample">
        <div className="wrap">
          <header className="band__head">
            <h2>Now open the job yourself.</h2>
            <p>Approve the outlets the way Maria would, then switch to your side and watch the agreed total move.</p>
          </header>
          <SampleJob />
          <p className="band__foot mono">The real screens, with a sample job. The address, people and prices are illustrative.</p>
        </div>
      </section>

      <section className="band band--split" id="sides">
        <div className="wrap">
          <header className="band__head">
            <h2>What you keep private stays private.</h2>
            <p>Quotes, changes and photos are shared. Receipts, margins and crew notes are not. Switch sides to see the difference.</p>
          </header>
          <TwoViews />
        </div>
      </section>

      <section className="band" id="pricing">
        <div className="wrap">
          <header className="band__head">
            <h2>One plan for your crew. Clients are always free.</h2>
            <p>Every plan includes unlimited jobs and client links.</p>
          </header>
          <PricingTiers light={<TileWall wall="card" />} />
          <p className="band__foot">
            <Link href="/pricing" className="link">
              Compare plans in detail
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
