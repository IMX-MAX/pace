import type { Metadata } from "next";
import { CardFeed } from "@/components/site/card-feed";
import { GuideArt } from "@/components/site/guide-art";
import { PageHero } from "@/components/site/page-hero";
import { StackArt } from "@/components/site/stack-art";
import { guideCard } from "@/content/guide-cards";
import { guides } from "@/content/guides";

export const metadata: Metadata = {
  title: "Guides",
  description: "Free guides, templates and checklists for renovation contractors: quotes, change orders, schedules, getting paid and wrapping up.",
  alternates: { types: { "application/rss+xml": "/guides/rss.xml" } },
};

export default function GuidesPage() {
  return (
    <>
      <PageHero
        title="Guides"
        lead="How to price, plan and get paid for renovation work, with wording you can copy and lists you can tick off."
        art={
          <StackArt>
            <GuideArt art={{ kind: "tree", root: ["Your next job", "start to finish"], items: [["Quote it", "price and pay", "done"], ["Run it", "dates and changes", "done"], ["Finish it", "the last bill", "now"]] }} />
          </StackArt>
        }
      />
      <CardFeed
        label="Show guides"
        rss="/guides/rss.xml"
        filters={[
          { value: "guide", label: "Guides" },
          { value: "template", label: "Templates" },
          { value: "checklist", label: "Checklists" },
          { value: "ai", label: "Time savers" },
        ]}
        cards={guides.map(guideCard)}
      />
    </>
  );
}
