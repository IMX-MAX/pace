import Link from "next/link";
import { AppRail, JobPage } from "@/components/preview/job-window";
import { faqGroups } from "@/content/faq";
import { getResource } from "@/content/resources";
import { money } from "@/lib/format";

/* Product: the job page itself, on the quote. */
export function ProductPanel() {
  return (
    <div className="shot real">
      <div className="app" role="img" aria-label="A job page in Pace, open on its itemized quote, with the agreed total and private job costs beside it.">
        <AppRail tab="quote" waiting={false} />
        <div className="desk__page" aria-hidden inert>
          <JobPage tab="quote" decision="approved" />
        </div>
      </div>
    </div>
  );
}

/* Resources: the two pages people copy from most often, already open. */
export function ResourcesPanel() {
  const open = [
    { slug: "talk-through-a-quote", action: "See talk quotes" },
    { slug: "change-order-template", action: "Open the template" },
  ];
  return (
    <div className="panes">
      {open.map(({ slug, action }) => {
        const r = getResource(slug);
        const list = r?.body.find((b) => b.list)?.list;
        if (!r || !list) return null;
        return (
          <div className="pane" key={slug}>
            <header>
              <h2>{r.title}</h2>
              <span className="mono">{r.minutes} min</span>
            </header>
            <ul className="pane__ticks">
              {list.slice(0, 5).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href={`/resources/${slug}`} className="link">
              {action}
            </Link>
          </div>
        );
      })}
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
