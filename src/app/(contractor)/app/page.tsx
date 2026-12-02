import { IconAlertCircleFilled, IconArrowRight, IconCircleCheckFilled, IconFileDollarFilled, IconHammer, IconHomeFilled, IconHourglassFilled, IconPlus } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CopyLink } from "@/components/app/copy-link";
import { SetupChecklist } from "@/components/app/setup-checklist";
import { JobBadge, QuoteBadge, ChangeBadge } from "@/components/app/status-badge";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtDay, fmtStamp, greeting, relativeDays, todayString } from "@/lib/dates";
import { cents, dollars } from "@/lib/money";
import { clientFirstName, jobLabel, loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const { org, member } = await requireMember();
  const jobs = await loadOrg(org.id);
  const today = todayString();
  const month = today.slice(0, 7);

  const active = jobs.filter((j) => j.project.status === "active");
  const awaiting = jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status));
  const blockers = jobs.flatMap((j) => [
    ...j.totals.pending.map((c) => ({ key: c.id, job: j, title: `CO-${c.number} · ${c.title}`, blocks: `${cents(c.amountCents, { sign: true })} change`, since: c.sentAt })),
    ...j.openDecisions.map((d) => ({ key: d.id, job: j, title: d.title, blocks: `blocks ${j.phases.find((p) => p.id === d.blocksPhaseId)?.name ?? "no phase"}${d.dueOn ? ` · due ${fmtDay(d.dueOn)}` : ""}`, since: d.createdAt })),
  ]).sort((a, b) => a.since.getTime() - b.since.getTime());
  const extras = jobs.flatMap((j) => j.totals.approved.filter((c) => c.decidedAt && c.decidedAt.toISOString().slice(0, 7) === month));
  const recent = jobs
    .flatMap((j) => j.changes.filter((c) => c.status !== "withdrawn").map((c) => ({ c, j })))
    .sort((a, b) => (b.c.decidedAt ?? b.c.sentAt).getTime() - (a.c.decidedAt ?? a.c.sentAt).getTime())
    .slice(0, 6);
  const finishing = active.filter((j) => j.project.finishesOn?.startsWith(month)).length;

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
        <header className="dash-head rise">
          <div>
            <h1 className="t-greeting" style={{ margin: 0 }}>
              {greeting()}, {member.name.split(" ")[0]}
            </h1>
            <p>
              {fmtDay(today, { weekday: true })} · {active.length} active job{active.length === 1 ? "" : "s"} · {blockers.length} decision{blockers.length === 1 ? "" : "s"} holding up work
            </p>
          </div>
        </header>

        <SetupChecklist org={org} jobs={jobs} />

        {jobs.length === 0 ? (
          <div className="card empty rise">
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
            <div className="grid g4">
              <Kpi i={0} icon={<IconHammer className="ti" size={16} aria-hidden />} label="Active jobs" value={String(active.length)} sub={`${finishing} finishing this month`} />
              <Kpi i={1} icon={<IconFileDollarFilled className="ti" size={16} aria-hidden />} label="Quotes awaiting approval" value={String(awaiting.length)} sub={`${dollars(awaiting.reduce((a, j) => a + (j.quote?.total ?? 0), 0))} out for signature`} />
              <Kpi i={2} icon={<IconAlertCircleFilled className="ti" size={16} aria-hidden />} label="Decisions holding work" value={String(blockers.length)} sub={blockers[0] ? `Oldest waiting since ${relativeDays(blockers[0].since)}` : "Nothing is waiting"} />
              <Kpi i={3} icon={<IconCircleCheckFilled className="ti" size={16} aria-hidden />} label="Approved extras" value={dollars(extras.reduce((a, c) => a + c.amountCents, 0), { sign: true })} sub={`${extras.length} change${extras.length === 1 ? "" : "s"} this month`} />
            </div>

            <div className="grid g-main" style={{ marginTop: 12 }}>
              <div className="card card--stack rise" style={{ "--i": 4 } as React.CSSProperties}>
                <div className="panel__head" style={{ paddingBottom: 12 }}>
                  <h3>Jobs</h3>
                </div>
                <div>
                  {jobs.map((j) => (
                    <Link key={j.project.id} href={`/app/projects/${j.project.id}`} className="job">
                      <span className="project__icon project__icon--mono"><IconHomeFilled className="ti" size={16} aria-hidden /></span>
                      <div style={{ minWidth: 0 }}>
                        <div className="job__title truncate">{j.project.name}</div>
                        <div className="job__sub truncate">{j.client?.name ?? "No client"}</div>
                      </div>
                      <div className="hide-sm">
                        <div className="t-caption">{j.current?.name ?? (j.project.status === "quoting" ? `Quote ${j.quote?.status ?? "draft"}` : "Not started")}</div>
                        <div className="job__sub">{j.next ? `${j.next.name} · ${fmtDay(j.next.startsOn)}` : j.project.finishesOn ? `Finish ${fmtDay(j.project.finishesOn)}` : "No dates yet"}</div>
                      </div>
                      <div className="hide-sm stack" style={{ gap: 4 }}>
                        <div className="meter meter--primary"><span style={{ width: `${j.progress}%` }} /></div>
                        <span className="t-caption muted num">{j.progress}% complete</span>
                      </div>
                      <div className="hide-sm"><JobBadge waiting={j.waitingOnClient} status={j.project.status} /></div>
                      <span className="muted"><IconArrowRight className="ti" size={16} aria-hidden /></span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="card card--stack rise" style={{ "--i": 5 } as React.CSSProperties}>
                <div className="panel__head" style={{ paddingBottom: 12 }}>
                  <h3>Holding up work</h3>
                  <span className="spacer" />
                  {blockers.length > 0 && <span className="badge">{blockers.length}</span>}
                </div>
                <div>
                  {blockers.length === 0 && <div className="blocker"><span className="t-label muted">Nothing is waiting on clients.</span></div>}
                  {blockers.map((b) => (
                    <div key={b.key} className="blocker">
                      <span className="blocker__icon"><IconHourglassFilled className="ti" size={16} aria-hidden /></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="t-ui truncate">{b.title}</div>
                        <div className="t-caption muted truncate" style={{ marginTop: 3 }}>
                          {jobLabel(b.job)} · {b.blocks} · {relativeDays(b.since)}
                        </div>
                      </div>
                      <CopyLink token={b.job.project.clientLinkToken} className="btn btn--outline btn--sm" label="Nudge" showIcon={false} toastText={`Link copied. Send it to ${clientFirstName(b.job)} as a reminder`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid g2" style={{ marginTop: 12 }}>
              <div className="card card--stack rise" style={{ "--i": 6 } as React.CSSProperties}>
                <div className="panel__head" style={{ paddingBottom: 12 }}><h3>Quotes awaiting approval</h3></div>
                <div>
                  {awaiting.length === 0 && <div className="blocker"><span className="t-label muted">No quotes out right now.</span></div>}
                  {awaiting.map((j) => (
                    <Link key={j.project.id} href={`/app/projects/${j.project.id}/quote`} className="blocker" style={{ textDecoration: "none", color: "inherit" }}>
                      <span className="srow-set__icon"><IconFileDollarFilled className="ti" size={16} aria-hidden /></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="t-ui truncate">{j.project.name}</div>
                        <div className="t-caption muted" style={{ marginTop: 3 }}>{j.client?.name} · sent {j.quote?.sentAt ? relativeDays(j.quote.sentAt) : "—"}</div>
                      </div>
                      <QuoteBadge status={j.quote!.status} />
                      <span className="num" style={{ fontWeight: 500, minWidth: 72, textAlign: "right" }}>{dollars(j.quote!.total)}</span>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="card rise" style={{ "--i": 7 } as React.CSSProperties}>
                <div className="panel__head" style={{ paddingBottom: 4 }}><h3>Recent changes</h3></div>
                {recent.length === 0 ? (
                  <div className="panel__body t-label muted">Change orders show up here once you send one.</div>
                ) : (
                  <div className="history">
                    {recent.map(({ c, j }) => (
                      <Link key={c.id} href={`/app/projects/${j.project.id}?tab=changes`} className="history__row" style={{ textDecoration: "none", color: "inherit" }}>
                        <span className="mono t-caption muted">CO-{c.number}</span>
                        <div style={{ minWidth: 0 }}>
                          <div className="truncate" style={{ fontWeight: 500 }}>{c.title}</div>
                          <div className="t-caption muted truncate">{jobLabel(j)} · {fmtStamp(c.decidedAt ?? c.sentAt)}</div>
                        </div>
                        <ChangeBadge status={c.status} />
                        <b className="num">{cents(c.amountCents, { sign: true })}</b>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </Page>
    </>
  );
}

function Kpi({ i, icon, label, value, sub }: { i: number; icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="card kpi rise" style={{ "--i": i } as React.CSSProperties}>
      <div className="kpi__top">{icon}{label}</div>
      <span className="t-metric">{value}</span>
      <span className="t-caption muted">{sub}</span>
    </div>
  );
}
