import { IconArrowRight, IconCalendar } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BillCompare } from "@/components/landing/bill-compare";
import { ChangeDemo } from "@/components/landing/change-demo";
import { QuoteBuilder } from "@/components/landing/quote-builder";
import { FeatureSection } from "@/components/site/feature-section";
import { PageHero } from "@/components/site/page-hero";
import { productLinks } from "@/content/site";
import { features } from "@/content/product";

export const metadata: Metadata = {
  title: "Product",
  description: "Quotes, progress, change orders, final bills, a no-account client portal and private job costs in one shared project record.",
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
        eyebrow="Product"
        title="Quote to walkthrough, on one shared record."
        lead="Pace gives you a real back office and gives your client one calm link. Here's everything it does."
      >
        <Link className="squish btn-lg" href="/pricing">
          See pricing
          <IconArrowRight className="ti" size={16} aria-hidden />
        </Link>
        <Link className="btn btn--outline btn-lg" href="/demo">
          <IconCalendar className="ti" size={16} aria-hidden />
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
