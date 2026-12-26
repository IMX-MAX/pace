import type { Metadata } from "next";
import { ResourcesPanel } from "@/components/site/hero-panels";
import { CardFeed } from "@/components/site/card-feed";
import { GuideArt } from "@/components/site/guide-art";
import { PageHero } from "@/components/site/page-hero";
import { kindLabel, resources } from "@/content/resources";

export const metadata: Metadata = {
  title: "Guides and templates",
  description: "Free guides, templates and checklists for renovation contractors: quotes, change orders, getting paid and wrapping up.",
};

export default function ResourcesPage() {
  return (
    <>
      <PageHero
        title="Guides for smoother jobs."
        lead="Free guides, templates and checklists, plus how to quote by voice and scan receipts in Pace."
        panel={<ResourcesPanel />}
      />
      <CardFeed
        label="Show resources"
        filters={[
          { value: "ai", label: "Time savers" },
          { value: "guide", label: "Guides" },
          { value: "template", label: "Templates" },
          { value: "checklist", label: "Checklists" },
        ]}
        cards={resources.map((r) => ({
          href: `/resources/${r.slug}`,
          group: r.kind,
          label: kindLabel[r.kind],
          meta: `${r.minutes} min read`,
          title: r.title,
          summary: r.summary,
          art: <GuideArt slug={r.slug} />,
        }))}
      />
    </>
  );
}
