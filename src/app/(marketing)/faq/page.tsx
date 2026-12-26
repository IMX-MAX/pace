import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/landing/faq-list";
import { FaqPanel } from "@/components/site/hero-panels";
import { PageHero } from "@/components/site/page-hero";
import { faqGroups } from "@/content/faq";

export const metadata: Metadata = { title: "Common questions", description: "Plain answers about client links, change orders, billing and getting set up." };

export default function FaqPage() {
  return (
    <>
      <PageHero title="Common questions." lead="What contractors ask us before they start." panel={<FaqPanel />} />
      <div className="wrap faqpage">
        <nav className="faqpage__toc" aria-label="FAQ topics">
          {faqGroups.map((g) => (
            <a key={g.id} href={`#${g.id}`}>{g.title}</a>
          ))}
        </nav>
        <div>
          {faqGroups.map((g) => (
            <section key={g.id} id={g.id} className="faqpage__group">
              <h2>{g.title}</h2>
              <FaqList items={g.items} openFirst={false} />
            </section>
          ))}
          <p className="t-label muted" style={{ marginTop: 32 }}>
            Still wondering? <Link className="textlink" href="/demo">Book a demo</Link> and ask us directly.
          </p>
        </div>
      </div>
    </>
  );
}
