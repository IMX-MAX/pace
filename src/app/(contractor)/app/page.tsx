import { IconArrowRight, IconCircleCheckFilled, IconFileDollarFilled, IconHomeFilled, IconHourglassFilled, IconPlus } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { CopyLink } from "@/components/app/copy-link";
import { DashHero } from "@/components/app/dashboard/hero";
import { JobCards } from "@/components/app/dashboard/job-cards";
import type { JobCard } from "@/components/app/dashboard/types";
import { ChangeBadge, QuoteBadge } from "@/components/app/status-badge";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtDay, fmtStamp, greeting, relativeDays, todayString } from "@/lib/dates";
import { cents, dollars } from "@/lib/money";
import { clientFirstName, type Job, jobLabel, loadArchived, loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function waitingOn(j: Job) {
  return [
    ...j.totals.pending.map((c) => ({ key: c.id, job: j, title: `CO-${c.number} · ${c.title}`, detail: `${cents(c.amountCents, { sign: true })} change`, since: c.sentAt })),
    ...j.openDecisions.map((d) => ({ key: d.id, job: j, title: d.title, detail: `Blocks ${j.phases.find((p) => p.id === d.blocksPhaseId)?.name ?? "no phase"}${d.dueOn ? ` · due ${fmtDay(d.dueOn)}` : ""}`, since: d.createdAt })),
  ];
}

export default async function DashboardPage() {
  const { org, member } = await requireMember();
  const [jobs, archived] = await Promise.all([loadOrg(org.id), loadArchived(org.id)]);
  const today = todayString();
  const month = today.slice(0, 7);

  const active = jobs.filter((j) => j.project.status === "active");
  const awaiting = jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status));
  const blockers = jobs.flatMap(waitingOn).sort((a, b) => a.since.getTime() - b.since.getTime());
  const extras = jobs.flatMap((j) => j.totals.approved.filter((c) => c.decidedAt && c.decidedAt.toISOString().slice(0, 7) === month));
  const finishing = active.filter((j) => j.project.finishesOn?.startsWith(month)).length;
  const recent = jobs
    .flatMap((j) => j.changes.filter((c) => c.status !== "withdrawn").map((c) => ({ c, j })))
    .sort((a, b) => (b.c.decidedAt ?? b.c.sentAt).getTime() - (a.c.decidedAt ?? a.c.sentAt).getTime())
    .slice(0, 6);

  const cards: JobCard[] = [
    ...jobs.map((j) => ({
      id: j.project.id,
      name: j.project.name,
      status: j.project.status,
      token: j.project.clientLinkToken,
      icon: j.project.icon,
      color: j.project.color,
      client: j.client?.name ?? "No client",
      clientFirst: clientFirstName(j),
      address: j.project.address,
      dates: j.project.startsOn ? `${fmtDay(j.project.startsOn)} – ${fmtDay(j.project.finishesOn)}` : null,
      now: j.project.status === "complete" ? "Finished" : (j.current?.name ?? (j.project.status === "quoting" ? `Quote ${j.quote?.status ?? "draft"}` : "Between phases")),
      next: j.next ? `Next: ${j.next.name} · ${fmtDay(j.next.startsOn)}` : j.project.finishesOn ? `Finish ${fmtDay(j.project.finishesOn)}` : "No dates yet",
      progress: j.project.status === "complete" ? 100 : j.progress,
      waiting: waitingOn(j).map((w) => ({ id: w.key, title: w.title, detail: w.detail, since: relativeDays(w.since) })),
      agreed: j.totals.agreed,
      quote: j.quote && { status: j.quote.status, total: j.quote.total },
      phases: j.phases.map((p) => ({ id: p.id, name: p.name, status: p.status })),
    })),
    ...archived.map(({ project: p, client }) => ({
      id: p.id, name: p.name, status: p.status, token: p.clientLinkToken, icon: p.icon, color: p.color,
      client: client?.name ?? "No client", clientFirst: client?.name.split(" ")[0] ?? "your client", address: p.address,
      dates: p.startsOn ? `${fmtDay(p.startsOn)} – ${fmtDay(p.finishesOn)}` : null,
      now: "Archived", next: p.finishesOn ? `Finished ${fmtDay(p.finishesOn)}` : "", progress: 100, waiting: [], agreed: 0, quote: null, phases: [],
    })),
  ];

  const summary = `${fmtDay(today, { weekday: true })} · ${plural(active.length, "active job")} · ${blockers.length ? `${plural(blockers.length, "thing")} waiting on clients` : "nothing waiting on clients"}`;

  return (
    <>
      <Topbar
        actions={
          <Link className="tpill" href="/app/projects/new" style={{ textDecoration: "none" }}>
            <IconPlus className="ti" size={16} aria-hidden />
            New job
          </Link>
        }
      >
        <span className="tpill">{org.name}</span>
      </Topbar>
      <Page>
        <DashHero greeting={`${greeting()}, ${member.name.split(" ")[0]}`} summary={summary} />

        {cards.length === 0 ? (
          <div className="card empty rise" style={{ marginTop: 28 }}>
            <span className="project__icon project__icon--mono"><IconHomeFilled className="ti" size={18} aria-hidden /></span>
            <div className="t-heading">Start your first job</div>
            <p>Add the client and the address, build the itemized quote, then send them their link. They don&apos;t need an account.</p>
            <Link className="squish" href="/app/projects/new" style={{ textDecoration: "none" }}>
              <IconPlus className="ti" size={16} aria-hidden />
              New job
            </Link>
          </div>
        ) : (
          <>
            <section className="dash-section">
              <div className="dash-section__head">
                <h2 className="t-heading">Waiting on clients</h2>
                {blockers.length > 0 && <span className="badge badge--outline num">{blockers.length}</span>}
              </div>
              {blockers.length === 0 ? (
                <div className="card dash-clear rise">
                  <IconCircleCheckFilled className="ti" size={16} aria-hidden />
                  Nothing is waiting on clients. Every job can keep moving.
                </div>
              ) : (
                <div className="waitcards">
                  {blockers.slice(0, 6).map((b, i) => (
                    <div key={b.key} className="card waitcard" style={{ "--i": i } as React.CSSProperties}>
                      <div className="waitcard__top">
                        <span className="waitcard__job">{jobLabel(b.job)}</span>
                        <span className="spacer" />
                        <IconHourglassFilled className="ti" size={12} aria-hidden />
                        {relativeDays(b.since)}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="waitcard__title truncate">{b.title}</div>
                        <div className="waitcard__detail truncate">{b.detail}</div>
                      </div>
                      <div className="waitcard__foot">
                        <CopyLink token={b.job.project.clientLinkToken} className="btn btn--outline btn--sm" label="Nudge" showIcon={false} toastText={`Link copied. Send it to ${clientFirstName(b.job)} as a reminder`} />
                        <Link href={`/app/projects/${b.job.project.id}?tab=changes`} className="btn btn--ghost btn--sm" style={{ textDecoration: "none" }}>Open</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <JobCards jobs={cards} />

            <div className="dash-bottom">
              <section className="dash-section">
                <div className="dash-section__head"><h2 className="t-heading">Activity</h2></div>
                <div className="card dash-feed rise">
                  {recent.length === 0 ? (
                    <div className="feed"><span className="t-label muted">Change orders show up here once you send one.</span></div>
                  ) : (
                    recent.map(({ c, j }) => (
                      <Link key={c.id} href={`/app/projects/${j.project.id}?tab=changes`} className="feed">
                        <span className="feed__icon"><span className="mono" style={{ fontSize: 10 }}>CO</span></span>
                        <div className="feed__text">
                          <div className="truncate"><b>{c.title}</b></div>
                          <div className="t-caption muted truncate">{jobLabel(j)} · {fmtStamp(c.decidedAt ?? c.sentAt)}</div>
                        </div>
                        <ChangeBadge status={c.status} />
                        <span className="num">{cents(c.amountCents, { sign: true })}</span>
                      </Link>
                    ))
                  )}
                </div>
              </section>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <section className="dash-section" style={{ marginTop: 0 }}>
                  <div className="dash-section__head">
                    <h2 className="t-heading">Quotes awaiting approval</h2>
                    <span className="spacer" />
                    <Link href="/app/quotes">All quotes <IconArrowRight className="ti" size={12} aria-hidden /></Link>
                  </div>
                  <div className="card dash-feed rise">
                    {awaiting.length === 0 && <div className="feed"><span className="t-label muted">No quotes out right now.</span></div>}
                    {awaiting.map((j) => (
                      <Link key={j.project.id} href={`/app/projects/${j.project.id}/quote`} className="feed">
                        <span className="feed__icon"><IconFileDollarFilled className="ti" size={14} aria-hidden /></span>
                        <div className="feed__text">
                          <div className="truncate"><b>{j.project.name}</b></div>
                          <div className="t-caption muted truncate">{j.client?.name} · sent {j.quote?.sentAt ? relativeDays(j.quote.sentAt) : "—"}</div>
                        </div>
                        <QuoteBadge status={j.quote!.status} />
                        <span className="num">{dollars(j.quote!.total)}</span>
                      </Link>
                    ))}
                  </div>
                </section>
                <section className="dash-section" style={{ marginTop: 0 }}>
                  <div className="dash-section__head"><h2 className="t-heading">This month</h2></div>
                  <div className="card month rise">
                    <div className="month__row"><span>Active jobs</span><b>{active.length}</b><span>{finishing} finishing</span></div>
                    <div className="month__row"><span>Out for signature</span><b>{dollars(awaiting.reduce((a, j) => a + (j.quote?.total ?? 0), 0))}</b><span>{plural(awaiting.length, "quote")}</span></div>
                    <div className="month__row"><span>Approved extras</span><b>{dollars(extras.reduce((a, c) => a + c.amountCents, 0), { sign: true })}</b><span>{plural(extras.length, "change")}</span></div>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </Page>
    </>
  );
}
