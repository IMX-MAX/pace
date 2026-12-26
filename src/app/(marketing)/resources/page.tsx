import type { Metadata } from "next";
import { ResourcesPanel } from "@/components/site/hero-panels";
import { CardFeed } from "@/components/site/card-feed";
import { GuideArt } from "@/components/site/guide-art";
import { PageHero } from "@/components/site/page-hero";
import { kindLabel, resources } from "@/content/resources";

export const metadata: Metadata = {
  title: "Resources",
  description: "Free guides, AI tool walkthroughs, templates and checklists for renovation contractors: talk quotes, assistant, change orders and closeouts.",
};

export default function ResourcesPage() {
  return (
    <>
      <PageHero
        title="Run cleaner jobs, quote to walkthrough."
        lead="Free guides, templates and checklists, plus walkthroughs for Pace's talk quotes, assistant and receipt scanning."
        panel={<ResourcesPanel />}
      />
      <CardFeed
        label="Show resources"
        filters={[
          { value: "ai", label: "AI tools" },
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
