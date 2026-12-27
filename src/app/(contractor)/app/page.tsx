import { EmptyArt } from "@/components/art/empty-art";
import { IconArrowRight, IconCircleCheckFilled, IconFileDollarFilled, IconHomeFilled, IconHourglassFilled, IconPlus } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { DashHero } from "@/components/app/dashboard/hero";
import { JobCards } from "@/components/app/dashboard/job-cards";
import type { JobCard } from "@/components/app/dashboard/types";
import { WorkQueue } from "@/components/app/dashboard/work-queue";
import { Page, Topbar } from "@/components/app/topbar";
import { daysLate, lateLabel, worstLate } from "@/lib/health";
import { APP_TIME_ZONE, fmtDay, fmtStampDay, greeting, relativeDays, todayString } from "@/lib/dates";
import { cents, dollars } from "@/lib/money";
import { loadArchived, loadOrg } from "@/server/queries/cached";
import { clientFirstName, type Job, jobLabel } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function waitingOn(j: Job) {
  return [
    ...j.totals.pending.map((c) => ({ key: c.id, job: j, title: `CO-${c.number} · ${c.title}`, detail: `${cents(c.amountCents, { sign: true })} change`, since: c.sentAt })),
    ...j.openSelections.map((d) => ({ key: d.id, job: j, title: `Pick: ${d.title}`, detail: `${cents(d.allowanceCents)} allowance${d.dueOn ? ` · due ${fmtDay(d.dueOn)}` : ""}`, since: d.createdAt })),
    ...j.openDecisions.map((d) => ({ key: d.id, job: j, title: d.title, detail: `Blocks ${j.phases.find((p) => p.id === d.blocksPhaseId)?.name ?? "no phase"}${d.dueOn ? ` · due ${fmtDay(d.dueOn)}` : ""}`, since: d.createdAt })),
  ];
}

export default async function DashboardPage() {
  const { org, member } = await requireMember();
  const [jobs, archived] = await Promise.all([loadOrg(org.id), loadArchived(org.id)]);
  const today = todayString();
  /* From 3 pm on, a job with work under way today and no log yet gets a reminder. */
  const afternoon = Number(new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(new Date())) >= 15;
  const month = today.slice(0, 7);

  const active = jobs.filter((j) => j.project.status === "active");
  const awaiting = jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status));
  const blockers = jobs.flatMap(waitingOn).sort((a, b) => a.since.getTime() - b.since.getTime());
  const extras = jobs.flatMap((j) => j.totals.approved.filter((c) => c.decidedAt && c.decidedAt.toISOString().slice(0, 7) === month));
  const finishing = active.filter((j) => j.project.finishesOn?.startsWith(month)).length;
  const unpaid = [...jobs.flatMap((j) => j.unpaid), ...jobs.flatMap((j) => (j.finalBill?.left ? [{ amountCents: j.finalBill.left, dueOn: null }] : []))];
  const overdue = unpaid.filter((i) => i.dueOn && i.dueOn < today).length;
  const recent = jobs
    .flatMap((j) => j.changes.filter((c) => c.status !== "withdrawn").map((c) => ({ c, j })))
    .sort((a, b) => (b.c.decidedAt ?? b.c.sentAt).getTime() - (a.c.decidedAt ?? a.c.sentAt).getTime())
    .slice(0, 5);

  const lateOn = (j: Job) => (j.project.status === "active" ? worstLate(j.phases, today) : undefined);
  /* Things only the contractor can clear: overdue invoices, to-dos that are due, overdue phases, unsent quotes and finished jobs still marked open. */
  const todos = jobs.flatMap((j) => {
    const late = lateOn(j);
    const href = `/app/projects/${j.project.id}`;
    return [
      ...j.unpaid.filter((i) => i.dueOn && i.dueOn < today).map((i) => ({ key: i.id, job: j, title: `${i.number} is overdue: ${cents(i.amountCents)}`, action: "Open money", href: `${href}?tab=money` })),
      ...j.openTodos.filter((t) => t.dueOn && t.dueOn <= today).map((t) => ({ key: t.id, job: j, title: t.title, action: t.dueOn! < today ? "Late" : "Due today", href })),
      ...(afternoon && !j.loggedToday && j.project.status === "active" && j.phases.some((p) => p.status === "active" && p.startsOn && p.endsOn && p.startsOn <= today && p.endsOn >= today) ? [{ key: `log-${j.project.id}`, job: j, title: "Log today while it's fresh", action: "Daily log", href: `${href}?tab=log` }] : []),
      ...(late ? [{ key: `late-${late.id}`, job: j, title: `${late.name} is ${lateLabel(daysLate(late, today))}`, action: "Update schedule", href: `${href}?tab=schedule` }] : []),
      ...(j.quote?.status === "draft" ? [{ key: `draft-${j.quote.id}`, job: j, title: j.quote.total ? `Quote ${j.quote.number} is ready to send` : `Quote ${j.quote.number} needs prices`, action: "Open quote", href: `${href}/quote` }] : []),
      ...(j.project.status === "active" && j.phases.length > 0 && j.phases.every((p) => p.status === "done") ? [{ key: `done-${j.project.id}`, job: j, title: "Every phase is done. Bill it and close it out", action: "Open job", href }] : []),
    ];
  });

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
      late: !!lateOn(j),
      next: lateOn(j) ? `${lateOn(j)!.name} is ${lateLabel(daysLate(lateOn(j)!, today))}` : j.next ? `Next: ${j.next.name} · ${fmtDay(j.next.startsOn)}` : j.project.finishesOn ? `Finish ${fmtDay(j.project.finishesOn)}` : "No dates yet",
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
      <Topbar>
        <span className="tpill">{org.name}</span>
      </Topbar>
      <Page lead={<DashHero greeting={`${greeting()}, ${member.name.split(" ")[0]}`} summary={summary} />}>
        {cards.length === 0 ? (
          <div className="card empty rise" style={{ marginTop: 28 }}>
            <EmptyArt scene="site" />
            <div className="t-heading">Start your first job</div>
            <p>Add the client and the address, build the itemized quote, then send them their link. They don&apos;t need an account.</p>
            <Link className="squish" href="/app/projects/new" style={{ textDecoration: "none" }}>
              <IconPlus className="ti" size={16} aria-hidden />
              New job
            </Link>
          </div>
        ) : (
          <>
            <div className="facts rise">
              <Link className="facts__cell" href="/app/schedule">
                <span className="facts__label">Active jobs</span>
                <b className="facts__value num">{active.length}</b>
                <span className="facts__note">{finishing ? `${finishing} finishing this month` : "none finishing this month"}</span>
              </Link>
              <Link className="facts__cell" href="/app/quotes">
                <span className="facts__label">Out for approval</span>
                <b className="facts__value num">{dollars(awaiting.reduce((a, j) => a + (j.quote?.total ?? 0), 0))}</b>
                <span className="facts__note">{plural(awaiting.length, "quote")}</span>
              </Link>
              <div className="facts__cell">
                <span className="facts__label">Invoices unpaid</span>
                <b className="facts__value num">{dollars(unpaid.reduce((a, i) => a + i.amountCents, 0))}</b>
                <span className="facts__note" data-tone={overdue ? "danger" : undefined}>{overdue ? `${overdue} overdue` : unpaid.length ? plural(unpaid.length, "invoice") : "all paid up"}</span>
              </div>
              <div className="facts__cell">
                <span className="facts__label">Extras this month</span>
                <b className="facts__value num">{dollars(extras.reduce((a, c) => a + c.amountCents, 0), { sign: true })}</b>
                <span className="facts__note">{plural(extras.length, "approved change")}</span>
              </div>
            </div>

            <div className="dash-grid">
              <div className="dash-col">
                <WorkQueue
                  yours={todos.map((t) => ({ key: t.key, title: t.title, detail: jobLabel(t.job), href: t.href, action: t.action }))}
                  theirs={blockers.map((b) => ({ key: b.key, title: b.title, detail: `${jobLabel(b.job)} · ${b.detail}`, since: relativeDays(b.since), href: `/app/projects/${b.job.project.id}?tab=changes`, token: b.job.project.clientLinkToken, first: clientFirstName(b.job) }))}
                />
                <JobCards jobs={cards} />
              </div>
              <div className="dash-col">
                <section className="card dash-panel rise">
                  <header className="dash-panel__head">
                    <h2>Quotes awaiting approval</h2>
                    <span className="spacer" />
                    <Link href="/app/quotes">All quotes</Link>
                  </header>
                  {awaiting.length === 0 && <p className="dash-panel__clear">No quotes out right now.</p>}
                  {awaiting.slice(0, 5).map((j) => (
                    <Link key={j.project.id} href={`/app/projects/${j.project.id}/quote`} className="dash-row">
                      <span className="dash-row__text">
                        <b className="truncate">{j.project.name}</b>
                        <span className="truncate">{j.client?.name} · sent {j.quote?.sentAt ? relativeDays(j.quote.sentAt) : "–"}</span>
                      </span>
                      <span className="dash-row__end">
                        <b className="num">{dollars(j.quote!.total)}</b>
                        <span>{j.quote!.status === "viewed" ? "Viewed" : "Not opened"}</span>
                      </span>
                    </Link>
                  ))}
                </section>
                <section className="card dash-panel rise">
                  <header className="dash-panel__head"><h2>Recent changes</h2></header>
                  {recent.length === 0 && <p className="dash-panel__clear">Changes show up here once you send one.</p>}
                  {recent.map(({ c, j }) => (
                    <Link key={c.id} href={`/app/projects/${j.project.id}?tab=changes`} className="dash-row">
                      <span className="dash-row__text">
                        <b className="truncate">{c.title}</b>
                        <span className="truncate">{jobLabel(j)} · {fmtStampDay(c.decidedAt ?? c.sentAt)}</span>
                      </span>
                      <span className="dash-row__end">
                        <b className="num">{cents(c.amountCents, { sign: true })}</b>
                        <span>{c.status === "approved" ? "Approved" : c.status === "declined" ? "Declined" : "Awaiting client"}</span>
                      </span>
                    </Link>
                  ))}
                </section>
              </div>
            </div>
          </>
        )}
      </Page>
    </>
  );
}
