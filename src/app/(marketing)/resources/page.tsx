import type { Metadata } from "next";
import { ResourcesPanel } from "@/components/site/hero-panels";
import { CardFeed } from "@/components/site/card-feed";
import { GuideArt } from "@/components/site/guide-art";
import { PageHero } from "@/components/site/page-hero";
import { kindLabel, resources } from "@/content/resources";

export const metadata: Metadata = {
  title: "Resources",
  description: "Free guides, templates and checklists for renovation contractors: change orders, quotes, payment schedules and walkthroughs.",
};

export default function ResourcesPage() {
  return (
    <>
      <PageHero
        title="Run cleaner jobs, quote to walkthrough."
        lead="Free guides, templates and checklists for quotes, changes, payments and the last day on site."
        panel={<ResourcesPanel />}
      />
      <CardFeed
        label="Show resources"
        filters={[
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
