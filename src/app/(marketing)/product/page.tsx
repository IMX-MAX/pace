import type { Metadata } from "next";
import Link from "next/link";
import { BillCompare } from "@/components/landing/bill-compare";
import { ChangeDemo } from "@/components/landing/change-demo";
import { QuoteBuilder } from "@/components/landing/quote-builder";
import { FeatureSection } from "@/components/site/feature-section";
import { ProductPanel } from "@/components/site/hero-panels";
import { PageHero } from "@/components/site/page-hero";
import { productLinks } from "@/content/site";
import { features } from "@/content/product";

export const metadata: Metadata = {
  title: "Product",
  description: "Quotes, change orders, photos, bills and job costs in one app, with a private link for each client.",
};

const demos: Record<string, React.ReactNode> = {
  quotes: <QuoteBuilder />,
  changes: <ChangeDemo />,
  billing: <BillCompare />,
};

export default function ProductPage() {
  return (
    <>
      <PageHero
        title="Everything for the job, from quote to final bill."
        lead="You run the job from one app. Your client follows along on one link. Here is everything it does."
        panel={<ProductPanel />}
      >
        <Link className="action" href="/sign-up">
          Start a project
        </Link>
        <Link className="action action--quiet" href="/demo">
          Book a demo
        </Link>
      </PageHero>
      <div className="wrap">
        <nav className="ptoc" aria-label="Product features" data-reveal>
          {productLinks.map(({ href, title, icon: Icon }) => (
            <Link key={href} href={href} className="ptoc__item">
              <Icon className="ti" size={16} aria-hidden />
              {title}
            </Link>
          ))}
        </nav>
      </div>
      {features.map((f, i) => (
        <FeatureSection key={f.id} feature={f} flip={i % 2 === 1}>
          {demos[f.id]}
        </FeatureSection>
      ))}
    </>
  );
}
