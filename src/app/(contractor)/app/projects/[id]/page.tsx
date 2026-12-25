import { liveThread } from "@/server/realtime";
import { IconEdit, IconEye, IconHomeFilled, IconLockFilled, IconReceipt } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChangeCard } from "@/components/app/change-card";
import { CopyLink } from "@/components/app/copy-link";
import { History } from "@/components/app/history";
import { Ledger } from "@/components/app/ledger";
import { PhotoForm } from "@/components/app/photo-form";
import { PhotoGrid } from "@/components/app/photo-grid";
import { EditJobButton, ProjectStatusButton, JobMoreButton } from "@/components/app/project-status";
import { ProjectThread } from "@/components/app/project-thread";
import { RecordIconPicker } from "@/components/ui/icon-picker";
import { loadThread } from "@/server/queries/messages";
import { AddPhaseDialog, AskDecisionDialog, SendChangeDialog } from "@/components/app/project-dialogs";
import { ProjectTabs } from "@/components/app/project-tabs";
import { DeleteCost, DeleteNote, NudgeButton, WithdrawChange, WithdrawDecision } from "@/components/app/record-actions";
import { QuoteBadge } from "@/components/app/status-badge";
import { ScheduleBoard } from "@/components/schedule/schedule-board";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtDay, fmtStamp, fmtStampDay, todayString } from "@/lib/dates";
import { notePreview, noteTitle } from "@/lib/markdown";
import { cents } from "@/lib/money";
import { loadPrivateRecord, loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";
import { readPrefs } from "@/content/preferences";
import { NewNoteButton } from "@/components/notes/new-note-button";
import { AddReceiptButton, OpenReceipt } from "@/components/app/receipts/receipt-controls";

export const metadata: Metadata = { title: "Job", robots: { index: false } };

const COST_LABEL = { materials: "Materials", labour: "Labour", subcontractor: "Subcontractors", permit: "Permits", other: "Other" } as const;

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  const [r, priv, thread, live] = await Promise.all([loadSharedRecord(id), loadPrivateRecord(id), loadThread(id), liveThread(id, { projectId: id })]);
  if (!r) notFound();

  const { project, client, quote, totals } = r;
  const prefs = readPrefs(org.prefs);
  const first = client?.name.split(" ")[0] ?? "the client";
  const approved = quote?.status === "approved";
  const blocked = new Map(r.openDecisions.filter((d) => d.blocksPhaseId).map((d) => [d.blocksPhaseId!, `Waiting: ${d.title}`]));
  const byKind = Object.entries(COST_LABEL).map(([k, label]) => ({ label, amount: priv.costs.filter((c) => c.kind === k).reduce((a, c) => a + c.amountCents, 0) })).filter((x) => x.amount);
  const margin = totals.agreed - priv.spent;
  const pending = r.changes.filter((c) => c.status === "pending");

  return (
    <>
      <Topbar
        actions={
          <>
            {approved && (
              <Link className="tpill" href={`/app/projects/${id}/bill`} style={{ textDecoration: "none" }}>
                <IconReceipt className="ti" size={16} aria-hidden />Final bill
              </Link>
            )}
            <Link className="tpill" href={`/p/${project.clientLinkToken}`} target="_blank" style={{ textDecoration: "none" }}>
              <IconEye className="ti" size={16} aria-hidden />Preview
            </Link>
            <CopyLink token={project.clientLinkToken} />
            {approved && <SendChangeDialog projectId={id} clientFirst={first} />}
          </>
        }
      >
        {client ? (
          <Link className="tpill" href={`/app/clients/${client.id}`} style={{ textDecoration: "none" }}><IconHomeFilled className="ti" size={16} aria-hidden />{client.name}</Link>
        ) : (
          <span className="tpill"><IconHomeFilled className="ti" size={16} aria-hidden />{project.name}</span>
        )}
      </Topbar>
      <Page>
        <header className="dash-head project-head rise" style={{ alignItems: "center" }}>
          <span className="project__icon project__icon--mono" style={{ width: 44, height: 44 }} data-color={project.color ?? undefined}><RecordIconPicker kind="project" id={project.id} value={project.icon} label="Job icon" /></span>
          <div className="project-head__text">
            <h1 className="t-title" style={{ margin: 0 }}>{project.name}</h1>
            <p>{client && <><Link className="head-link" href={`/app/clients/${client.id}`}>{client.name}</Link>{(project.address || project.startsOn) && " · "}</>}{[project.address, project.startsOn && `${fmtDay(project.startsOn)} – ${fmtDay(project.finishesOn)}`].filter(Boolean).join(" · ")}</p>
          </div>
          <EditJobButton id={project.id} />
          <ProjectStatusButton job={{ id: project.id, name: project.name, status: project.status, token: project.clientLinkToken }} />
          <JobMoreButton job={{ id: project.id, name: project.name, status: project.status, token: project.clientLinkToken }} />
          {r.current && <span className="badge">{r.current.name} · {r.progress}%</span>}
          {r.openDecisions.length + pending.length > 0 && <span className="badge badge--wait">{r.openDecisions.length + pending.length} waiting on {first}</span>}
        </header>

        <div className="client__grid project-grid">
          <ProjectTabs
            hide={[...(prefs.photos ? [] : (["photos"] as const)), ...(prefs.messages ? [] : (["messages"] as const))]}
            panels={{
              quote: (
                <section className="card card--stack">
                  <div className="panel__head" style={{ paddingBottom: 12 }}>
                    <h3>Itemized quote</h3>
                    <span className="spacer" />
                    {quote && <QuoteBadge status={quote.status} />}
                    {quote && !approved && (
                      <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/quote`}><IconEdit className="ti" size={14} aria-hidden />Edit quote</Link>
                    )}
                    {approved && <span className="t-caption muted">Approved by {first} {fmtStampDay(quote.approvedAt)}</span>}
                  </div>
                  {quote?.sections.map((s) => (
                    <div key={s.id}>
                      <div className="qsec__head"><span className="t-ui">{s.title}</span><span className="spacer" /><span className="num t-ui">{cents(s.totalCents)}</span></div>
                      {s.items.map((i) => (
                        <div key={i.id} className="qline">
                          <span>{i.description}</span>
                          <span className="muted">{Number(i.quantity).toLocaleString()} {i.unit ?? ""}</span>
                          <span className="muted">{cents(i.unitPriceCents)}</span>
                          <span>{cents(i.totalCents)}</span>
                        </div>
                      ))}
                      {s.items.length === 0 && <div className="qline"><span className="muted">No lines yet</span><span /><span /><span /></div>}
                    </div>
                  ))}
                  {quote && (
                    <div className="qline" style={{ padding: "12px 16px" }}>
                      <span className="t-ui">Quote total</span><span className="muted">HST {cents(quote.tax)}</span><span /><span className="t-ui">{cents(quote.total)}</span>
                    </div>
                  )}
                </section>
              ),
              schedule: (
                <section className="card">
                  <div className="panel__head">
                    <h3>Schedule</h3><span className="spacer" />
                    <AddPhaseDialog projectId={id} defaultStart={r.phases.at(-1)?.endsOn ?? project.startsOn ?? todayString()} />
                  </div>
                  <ScheduleBoard editable shadeWeekends={!prefs.weekends} projects={[{ id, name: project.name, live: project.status === "active", phases: r.phases.map((p) => ({ id: p.id, name: p.name, startsOn: p.startsOn, endsOn: p.endsOn, status: p.status, waiting: blocked.get(p.id)?.replace(/^Waiting: /, "") })) }]} />
                </section>
              ),
              photos: (
                <section className="card">
                  <div className="panel__head"><h3>Progress photos</h3><span className="spacer" /><span className="t-caption muted">Posted photos show on the client link</span></div>
                  <div className="panel__body stack" style={{ gap: 20 }}>
                    <PhotoForm projectId={id} phases={r.phases.map((p) => ({ id: p.id, name: p.name }))} />
                    <PhotoGrid photos={r.photos} phases={new Map(r.phases.map((p) => [p.id, p.name]))} editable empty="No photos yet. Clients like seeing progress, so post a few from site." />
                  </div>
                </section>
              ),
              changes: (
                <div className="stack" style={{ gap: 12 }}>
                  {!approved && <div className="card card__pad t-label muted">Changes start once {first} approves the quote. Until then, edit the quote itself.</div>}
                  {pending.map((c) => (
                    <ChangeCard key={c.id} change={c} agreed={totals.agreed} actions={<><WithdrawChange id={c.id} /><NudgeButton token={project.clientLinkToken} first={first} /></>} />
                  ))}
                  {approved && pending.length === 0 && <div className="card card__pad t-label muted">No changes waiting on {first}.</div>}
                  {prefs.decisions && <div className="card">
                    <div className="panel__head" style={{ paddingBottom: 4 }}>
                      <h3>Decisions</h3><span className="spacer" />
                      <AskDecisionDialog projectId={id} clientFirst={first} phases={r.phases.map((p) => ({ id: p.id, name: p.name }))} />
                    </div>
                    {r.decisions.length === 0 ? (
                      <div className="panel__body t-label muted">Ask {first} to pick finishes and colors here. Each answer is saved with the time.</div>
                    ) : (
                      <div className="history">
                        {r.decisions.map((d) => (
                          <div key={d.id} className="history__row">
                            <span className="mono t-caption muted">Ask</span>
                            <div style={{ minWidth: 0 }}>
                              <div className="truncate" style={{ fontWeight: 500 }}>{d.title}</div>
                              <div className="t-caption muted">{d.decidedAt ? `${d.choice} · ${fmtStamp(d.decidedAt)}` : d.options.join(" / ")}</div>
                            </div>
                            {d.decidedAt ? <span className="badge badge--good">Decided</span> : <span className="badge badge--wait">Waiting</span>}
                            {!d.decidedAt ? <WithdrawDecision id={d.id} /> : <span />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>}
                  <div className="card">
                    <div className="panel__head" style={{ paddingBottom: 4 }}><h3>Change history</h3></div>
                    <History changes={r.changes} />
                  </div>
                </div>
              ),
              messages: (
                <section className="card thread-card">
                  <div className="panel__head thread-card__head"><h3>Messages with {first}</h3><span className="t-caption muted">{first} sees this thread on their client link</span></div>
                  <ProjectThread projectId={id} items={thread} clientFirst={first} live={live} />
                </section>
              ),
            }}
          />

          <div className="stack" style={{ gap: 12 }}>
            <div className="card">
              <div className="panel__head"><h3>Agreed total</h3><span className="spacer" /><span className="t-caption muted">{first} sees this</span></div>
              <Ledger totals={totals} approvedAt={quote?.approvedAt ?? null} taxRateBps={quote?.taxRateBps} />
            </div>
            <div className="card card--stack private-card">
              <div className="panel__head" style={{ paddingBottom: 12 }}>
                <h3>{prefs.costs ? "Job costs" : "Internal"}</h3><span className="spacer" />
                <span className="private-tag"><IconLockFilled className="ti" size={12} aria-hidden />Only you</span>
              </div>
              {prefs.costs && <>
              <div className="ledger">
                {byKind.map((k) => <div key={k.label} className="ledger__row"><span>{k.label}</span><b>{cents(k.amount)}</b></div>)}
                <div className="ledger__total"><span className="t-ui">Spent to date</span><span className="t-heading num" style={{ marginLeft: "auto" }}>{cents(priv.spent)}</span></div>
                {totals.agreed > 0 && (
                  <div className="ledger__row"><span className="muted">Projected margin</span><b className={`delta ${margin >= 0 ? "delta--up" : "delta--down"}`}>{cents(margin)} · {Math.round((margin / totals.agreed) * 100)}%</b></div>
                )}
              </div>
              <div className="panel__body">
                <div className="row"><div className="insp-label">Receipts</div><span className="spacer" /><AddReceiptButton projectId={id} /></div>
                <div className="stack" style={{ gap: 2, margin: "0 -8px" }}>
                  {priv.costs.length === 0 && <span className="t-caption muted" style={{ padding: "4px 8px" }}>Costs and receipts you add stay private.</span>}
                  {priv.costs.map((c) => (
                    <div key={c.id} className="srow">
                      {c.receiptId ? (
                        <OpenReceipt projectId={id} receiptId={c.receiptId}>
                          <IconReceipt className="ti" size={16} aria-hidden />
                          <span className="srow__label">{c.vendor ?? COST_LABEL[c.kind]}</span>
                          <span className="srow__meta">{fmtDay(c.incurredOn)} · {cents(c.amountCents, { exact: true })}</span>
                        </OpenReceipt>
                      ) : (
                        <>
                          <IconReceipt className="ti" size={16} aria-hidden />
                          <span className="srow__label">{c.vendor ?? COST_LABEL[c.kind]}</span>
                          <span className="srow__meta">{fmtDay(c.incurredOn)} · {cents(c.amountCents, { exact: true })}</span>
                        </>
                      )}
                      <DeleteCost id={c.id} />
                    </div>
                  ))}
                </div>
              </div>
              </>}
              <div className="panel__body">
                <div className="row"><div className="insp-label">Internal notes</div><span className="spacer" /><NewNoteButton projectId={id} /></div>
                <div className="stack" style={{ gap: 8 }}>
                  {priv.notes.length === 0 && <span className="t-caption muted">Notes for your crew. The client never sees them.</span>}
                  {priv.notes.map((n) => (
                    <div key={n.id} className="note-row">
                      <Link href={`/app/projects/${id}/notes/${n.id}`} className="note-row__link">
                        <span className="note-row__title">{n.title || noteTitle(n.body)}</span>
                        <span className="t-caption muted note-row__preview">{notePreview(n.body, !n.title)}</span>
                        <span className="t-caption muted">{fmtStamp(n.updatedAt)}</span>
                      </Link>
                      <DeleteNote id={n.id} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}
