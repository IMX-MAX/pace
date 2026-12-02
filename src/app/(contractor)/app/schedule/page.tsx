import { IconCalendarFilled } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Page, Topbar } from "@/components/app/topbar";
import { addDays, daysBetween, fmtDay, toDay, todayString } from "@/lib/dates";
import { loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Schedule", robots: { index: false } };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const [{ org }, { range }] = await Promise.all([requireMember(), searchParams]);
  const jobs = (await loadOrg(org.id)).filter((j) => j.project.status !== "archived" && j.phases.length);
  const weeks = range === "quarter" ? 13 : 4;
  const today = todayString();
  const start = addDays(today, -((toDay(today).getUTCDay() + 6) % 7));
  const span = weeks * 7;
  const end = addDays(start, span - 1);
  const pct = (day: string) => (Math.min(Math.max(daysBetween(start, day), 0), span) / span) * 100;
  const weekStarts = Array.from({ length: weeks }, (_, i) => addDays(start, i * 7));

  return (
    <>
      <Topbar
        actions={
          <div className="segmented" role="group" aria-label="Range">
            {[["month", "4 weeks"], ["quarter", "Quarter"]].map(([v, l]) => (
              <Link key={v} href={`/app/schedule?range=${v}`} className="segmented__opt" aria-pressed={(v === "quarter") === (weeks === 13)} style={{ textDecoration: "none" }}>{l}</Link>
            ))}
          </div>
        }
      >
        <span className="tpill"><IconCalendarFilled className="ti" size={16} aria-hidden />Schedule</span>
      </Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Schedule</h1><p>{fmtDay(start)} – {fmtDay(end)} across every job. Amber means a client decision is holding a phase.</p></div></header>
        <section className="card card--stack">
          {jobs.length === 0 ? (
            <div className="empty"><p>Add phases on a job&apos;s Schedule tab and they show up here.</p></div>
          ) : (
            <div className="gantt">
              <div className="gantt__row gantt__head">
                <div className="gantt__label">Job / phase</div>
                <div className="gantt__track" style={{ backgroundSize: `${100 / weeks}% 100%` }}>
                  {weekStarts.map((w) => <span key={w} className="gantt__tag" style={{ left: `calc(${pct(w)}% + 6px)` }}>{fmtDay(w)}</span>)}
                </div>
              </div>
              {jobs.map((j) => {
                const blocked = new Map(j.openDecisions.filter((d) => d.blocksPhaseId).map((d) => [d.blocksPhaseId!, d.title]));
                return [
                  <div key={j.project.id} className="gantt__row gantt__job">
                    <Link className="gantt__label truncate" href={`/app/projects/${j.project.id}?tab=schedule`} style={{ color: "inherit" }}>{j.project.name}</Link>
                    <div className="gantt__track" style={{ backgroundSize: `${100 / weeks}% 100%` }}><span className="gantt__today" style={{ left: `${pct(today)}%` }} /></div>
                  </div>,
                  ...j.phases.map((ph) => {
                    const from = ph.startsOn;
                    const to = ph.endsOn ?? ph.startsOn;
                    const visible = to && from && to >= start && from <= end;
                    const why = blocked.get(ph.id);
                    const s = why ? "blocked" : ph.status;
                    const left = from ? pct(from) : 0;
                    const width = Math.max(((daysBetween(from ?? start, addDays(to ?? start, 1)) / span) * 100) - Math.max(0, ((daysBetween(from ?? start, start)) / span) * 100), 1.5);
                    return (
                      <div key={ph.id} className="gantt__row">
                        <div className="gantt__label truncate muted">{ph.name}</div>
                        <div className="gantt__track" style={{ backgroundSize: `${100 / weeks}% 100%` }}>
                          <span className="gantt__today" style={{ left: `${pct(today)}%` }} />
                          {visible && (
                            <span className="gantt__bar" data-s={s} style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }} tabIndex={0} aria-label={`${ph.name} · ${fmtDay(from)} – ${fmtDay(to)}`} data-tip={`${fmtDay(from)} – ${fmtDay(to)}`}>
                              <span className="gantt__text">{why ? `Waiting: ${why}` : ph.name}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  }),
                ];
              })}
            </div>
          )}
        </section>
      </Page>
    </>
  );
}
