import { AppRail, JobPage } from "@/components/preview/job-window";
import { faqGroups } from "@/content/faq";
import type { ProjectTab } from "@/content/project-tabs";

/* Product: the job page itself, on the quote unless told otherwise. */
export function ProductPanel({ tab = "quote", label = "A job page in Pace, open on its quote, with the agreed total and private job costs beside it." }: { tab?: ProjectTab; label?: string }) {
  return (
    <div className="shot real">
      <div className="app" role="img" aria-label={label}>
        <AppRail tab={tab} waiting={false} />
        <div className="desk__page" aria-hidden inert>
          <JobPage tab={tab} decision="approved" />
        </div>
      </div>
    </div>
  );
}

/* FAQ: where to look, and the question that comes first. */
export function FaqPanel() {
  const first = faqGroups[0].items[0];
  const second = faqGroups[0].items[2];
  return (
    <div className="panes">
      <div className="pane">
        <header>
          <h2>Find your question</h2>
          <span className="mono">{faqGroups.reduce((n, g) => n + g.items.length, 0)} answers</span>
        </header>
        <nav className="pane__rows" aria-label="FAQ topics">
          {faqGroups.map((g) => (
            <a key={g.id} href={`#${g.id}`}>
              <b>{g.title}</b>
              <span>{g.items.length} questions</span>
            </a>
          ))}
        </nav>
      </div>
      <div className="pane">
        <header>
          <h2>Asked first</h2>
        </header>
        <div className="pane__asked">
          {[first, second].map((f) => (
            <div key={f.q}>
              <b>{f.q}</b>
              <p>{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
