import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { ResourceCard } from "@/components/site/resource-card";
import { type ResourceKind, resources } from "@/content/resources";

export const metadata: Metadata = {
  title: "Resources",
  description: "Free guides, templates and checklists for renovation contractors: change orders, quotes, payment schedules and walkthroughs.",
};

const groups: { id: string; kind: ResourceKind; title: string; note: string }[] = [
  { id: "guides", kind: "guide", title: "Guides", note: "How crews price, communicate and get paid." },
  { id: "templates", kind: "template", title: "Templates", note: "Copy them into Pace or any tool you use." },
  { id: "checklists", kind: "checklist", title: "Checklists", note: "Run through these before the big moments." },
];

export default function ResourcesPage() {
  return (
    <>
      <PageHero eyebrow="Resources" title="Run cleaner jobs, quote to walkthrough." lead="Free guides, templates and checklists from crews who've argued about one too many extras." />
      {groups.map((g) => (
        <section key={g.id} id={g.id} className="pagesec" style={{ scrollMarginTop: 80 }}>
          <div className="wrap">
            <div className="pagesec__head">
              <div>
                <h2>{g.title}</h2>
                <p>{g.note}</p>
              </div>
            </div>
            <div className="rgrid">
              {resources
                .filter((r) => r.kind === g.kind)
                .map((r, i) => (
                  <ResourceCard key={r.slug} r={r} delay={i} />
                ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
