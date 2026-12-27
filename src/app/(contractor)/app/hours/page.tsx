import type { Metadata } from "next";
import Link from "next/link";
import { ClockPanel } from "@/components/clock/clock-panel";
import { DeleteHours, HoursDialog } from "@/components/clock/hours-dialog";
import { OnTheClock } from "@/components/clock/on-the-clock";
import { EmptyArt } from "@/components/art/empty-art";
import { PageLead } from "@/components/app/job/job-hero";
import { Page, Topbar } from "@/components/app/topbar";
import { readPrefs } from "@/content/preferences";
import { addDays, fmtDay, todayString } from "@/lib/dates";
import { costOf, fmtMinutes, fmtTime, timeInZone, weekStart, workedMinutes } from "@/lib/hours";
import { IconChevronLeft, IconChevronRight, IconDownload } from "@/lib/icons";
import { cents } from "@/lib/money";
import { loadClockJobs, loadLastJob, loadOnTheClock, loadWeek, type TimeRow } from "@/server/queries/time";
import { loadTeam } from "@/server/queries/team";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Hours", robots: { index: false } };

const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const LETTERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const total = (rows: TimeRow[]) => rows.reduce((a, r) => a + workedMinutes(r), 0);

export default async function HoursPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const [{ org, member }, { week: asked }] = await Promise.all([requireMember({ crew: true }), searchParams]);
  const boss = member.role === "owner" || member.role === "admin";
  // A member or crew sees their own hours. What anyone costs is for owners and admins.
  const everyone = boss || member.role === "viewer";
  const today = todayString();
  const thisWeek = weekStart(today);
  const week = asked && DAY.test(asked) && weekStart(asked) <= thisWeek ? weekStart(asked) : thisWeek;
  const on = readPrefs(org.prefs).clock;
  const [rows, running, jobs, lastJob, team] = await Promise.all([loadWeek(org.id, week, everyone ? undefined : member.id), loadOnTheClock(org.id), loadClockJobs(org.id), loadLastJob(member.id), boss ? loadTeam(org.id) : []]);
  const done = rows.filter((r) => r.endedAt);
  const mine = running.find((r) => r.memberId === member.id) ?? null;
  const others = everyone ? running.filter((r) => r !== mine) : [];
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const all = total(done);
  const cost = done.reduce((a, r) => a + (r.hourlyCostCents ? costOf(workedMinutes(r), r.hourlyCostCents) : 0), 0);
  const unpriced = boss && done.some((r) => r.hourlyCostCents === null);
  const people = [...new Map(done.map((r) => [r.memberId ?? r.memberName, r.memberName]))].map(([key, name]) => ({ key, name, rows: done.filter((r) => (r.memberId ?? r.memberName) === key) })).sort((a, b) => a.name.localeCompare(b.name));
  const href = (w: string) => (w === thisWeek ? "/app/hours" : `/app/hours?week=${w}`);

  return (
    <>
      <Topbar actions={boss && done.length > 0 && <a className="tpill" href={`/api/hours?week=${week}`} download><IconDownload className="ti" size={16} aria-hidden />Download</a>}><span className="tpill">Hours</span></Topbar>
      <Page lead={<PageLead scene="site" title="Hours" info={boss ? "Everyone clocks in from their own phone. Finished hours count toward each job's cost, using the hourly cost you set under Settings, Team." : "Clock in when you start and stop when you're done. Your hours go straight to the office."} />}>
        <div className="hours">
          <div className="hours__now">
            {member.role !== "viewer" && (on || mine ? <ClockPanel key={mine?.startedAt ?? "off"} clock={mine} jobs={jobs} lastJob={lastJob} /> : <section className="card clock"><p className="clock__none">The time clock is turned off. {boss ? <Link className="head-link" href="/app/settings/preferences">Turn it on in Settings</Link> : "Ask an admin to turn it on."}</p></section>)}
            {everyone && <OnTheClock people={others} />}
          </div>

          <div className="hours__week">
            <section className="card">
              <div className="panel__head hours__head">
                <h3>{week === thisWeek ? "This week" : `${fmtDay(week)} – ${fmtDay(days[6])}`}</h3>
                <span className="hours__nav">
                  <Link className="icon-btn" href={href(addDays(week, -7))} aria-label="Week before" scroll={false}><IconChevronLeft className="ti" size={16} aria-hidden /></Link>
                  {week < thisWeek ? <Link className="icon-btn" href={href(addDays(week, 7))} aria-label="Week after" scroll={false}><IconChevronRight className="ti" size={16} aria-hidden /></Link> : <span className="icon-btn" aria-hidden data-off=""><IconChevronRight className="ti" size={16} /></span>}
                </span>
                <span className="spacer" />
                {boss && jobs.length > 0 && <HoursDialog people={team} jobs={jobs} day={week === thisWeek ? today : days[0]} />}
              </div>
              <div className="hours__sum">
                <div><b>{fmtMinutes(all)}</b><span>{everyone ? "worked by the team" : "worked"}</span></div>
                {boss && <div><b>{cents(cost)}</b><span>{unpriced ? <Link className="head-link" href="/app/settings/team">some people have no hourly cost</Link> : "labour cost"}</span></div>}
              </div>
              {everyone && people.length > 0 ? (
                <div className="hgrid" role="table" aria-label="Hours by person and day">
                  <div className="hgrid__row hgrid__row--head" role="row"><span role="columnheader">Person</span>{days.map((d, i) => <span key={d} role="columnheader" data-today={d === today ? "" : undefined}>{LETTERS[i]}<small>{d.slice(8).replace(/^0/, "")}</small></span>)}<span role="columnheader">Total</span></div>
                  {people.map((p) => (
                    <div key={p.key} className="hgrid__row" role="row">
                      <span role="rowheader" className="truncate">{p.name}</span>
                      {days.map((d) => { const m = total(p.rows.filter((r) => r.day === d)); return <span key={d} role="cell" data-none={m ? undefined : ""}>{m ? fmtMinutes(m) : "–"}</span>; })}
                      <b role="cell">{fmtMinutes(total(p.rows))}</b>
                    </div>
                  ))}
                </div>
              ) : !everyone && done.length > 0 && <WeekBars days={days} rows={done} today={today} />}
            </section>

            <section className="card">
              {done.length === 0 ? (
                <div className="empty"><EmptyArt scene="site" /><p>{week === thisWeek ? "No finished hours yet this week. They show up here after someone stops the clock." : "Nobody clocked in that week."}</p></div>
              ) : (
                [...days].reverse().map((d) => {
                  const of = done.filter((r) => r.day === d);
                  if (!of.length) return null;
                  return (
                    <div key={d} className="hday">
                      <div className="hday__head"><b>{fmtDay(d, { weekday: true })}</b><span>{fmtMinutes(total(of))}</span></div>
                      {of.map((r) => (
                        <div key={r.id} className="hday__row">
                          <div className="hday__main">
                            <b className="truncate">{everyone ? r.memberName : r.job}</b>
                            <span className="t-caption muted">{[everyone && r.job, r.section, r.note].filter(Boolean).join(" · ")}</span>
                          </div>
                          <span className="hday__when">{fmtTime(r.startedAt)} – {fmtTime(r.endedAt!)}{r.breakMinutes > 0 && <small>{fmtMinutes(r.breakMinutes)} break</small>}</span>
                          <b className="num hday__total">{fmtMinutes(workedMinutes(r))}</b>
                          {boss && (
                            <span className="hday__tools">
                              <HoursDialog people={team} jobs={jobs} day={d} entry={{ id: r.id, projectId: r.projectId, job: r.job, who: r.memberName, day: r.day, from: timeInZone(r.startedAt), to: timeInZone(r.endedAt!), breakMinutes: r.breakMinutes, note: r.note }} />
                              <DeleteHours id={r.id} who={r.memberName} />
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </div>
      </Page>
    </>
  );
}

function WeekBars({ days, rows, today }: { days: string[]; rows: TimeRow[]; today: string }) {
  const by = days.map((d) => total(rows.filter((r) => r.day === d)));
  const top = Math.max(480, ...by);
  return (
    <div className="hbars" role="img" aria-label={days.map((d, i) => `${LETTERS[i]} ${fmtMinutes(by[i])}`).join(", ")}>
      {days.map((d, i) => (
        <div key={d} data-today={d === today ? "" : undefined}>
          <span className="hbars__n">{by[i] ? fmtMinutes(by[i]) : ""}</span>
          <i style={{ height: `${(by[i] / top) * 100}%`, "--i": i } as React.CSSProperties} />
          <span>{LETTERS[i]}</span>
        </div>
      ))}
    </div>
  );
}
