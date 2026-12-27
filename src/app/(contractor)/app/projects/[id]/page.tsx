import { InfoTip } from "@/components/ui/info-tip";
import { liveThread } from "@/server/realtime";
import { SignatureMark } from "@/components/signing/signature-mark";
import { fmtMinutes, workedMinutes } from "@/lib/hours";
import { loadJobHours } from "@/server/queries/time";
import { IconClock, IconEdit, IconEye, IconTemplate, IconHomeFilled, IconLockFilled, IconNote, IconReceipt } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChangeCard } from "@/components/app/change-card";
import { CopyLink } from "@/components/app/copy-link";
import { History } from "@/components/app/history";
import { FileDrop, FileTools } from "@/components/app/job/file-drop";
import { FileList } from "@/components/app/job/file-list";
import { BillCustomDialog, BillMilestone, BudgetDialog, CostSection, InvoiceActions, LogTools } from "@/components/app/job/job-dialogs";
import { DrawArt } from "@/components/app/job/draw-art";
import { JobHero } from "@/components/app/job/job-hero";
import { artOf } from "@/lib/job-art";
import { aiReady } from "@/server/ai/mistral";
import { BudgetTable, InvoiceRows, LogEntry, NextSteps, type InvoiceRow, type Step } from "@/components/app/job/money";
import { SelectionsCard } from "@/components/app/job/selections-card";
import { TodoList } from "@/components/app/job/todo-list";
import { EmptyArt } from "@/components/art/empty-art";
import { ActionButton } from "@/components/app/action-button";
import { markInvoicePaid } from "@/app/actions/progress";
import { setPhaseStatus } from "@/app/actions/schedule";
import { Ledger } from "@/components/app/ledger";
import { PhotoForm } from "@/components/app/photo-form";
import { PhotoGrid } from "@/components/app/photo-grid";
import { EditJobButton, ProjectStatusButton, JobMoreButton } from "@/components/app/project-status";
import { ProjectThread } from "@/components/app/project-thread";
import { RecordIconPicker } from "@/components/ui/icon-picker";
import { loadThread } from "@/server/queries/messages";
import { AddPhaseDialog, AskDecisionDialog, RecordPaymentDialog, SendChangeDialog } from "@/components/app/project-dialogs";
import { ProjectTabs } from "@/components/app/project-tabs";
import { DeleteCost, DeleteNote, NudgeButton, WithdrawChange, WithdrawDecision } from "@/components/app/record-actions";
import { QuoteBadge } from "@/components/app/status-badge";
import { KeepScheduleDialog, ReadyScheduleDialog } from "@/components/app/job/ready-schedule";
import { Shot } from "@/components/photos/marks-layer";
import { TeamNotes } from "@/components/team/team-thread";
import { closestReady, nextWorkday } from "@/lib/schedule-plan";
import { loadComments, loadTaggable } from "@/server/comments";
import { ScheduleBoard } from "@/components/schedule/schedule-board";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtDay, fmtStamp, fmtStampDay, todayString } from "@/lib/dates";
import { PaperLink } from "@/components/paper/print-button";
import { notePreview, noteTitle } from "@/lib/markdown";
import { cents } from "@/lib/money";
import { daysLate, lateLabel, worstLate } from "@/lib/health";
import { dayInZone } from "@/lib/dates";
import { loadTeam } from "@/server/queries/team";
import { billingOf } from "@/server/totals";
import { loadFiles, loadLogs, loadPrivateRecord, loadSchedules, loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";
import { readPrefs } from "@/content/preferences";
import { NewNoteButton } from "@/components/notes/new-note-button";
import { AddReceiptButton, OpenReceipt } from "@/components/app/receipts/receipt-controls";

export const metadata: Metadata = { title: "Job", robots: { index: false } };

const COST_LABEL = { materials: "Materials", labour: "Labour", subcontractor: "Subcontractors", permit: "Permits", other: "Other" } as const;

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org, member }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  const [r, priv, thread, live, logs, files, team, hours, taggable, comments, savedSchedules] = await Promise.all([
    loadSharedRecord(id),
    loadPrivateRecord(id),
    loadThread(id),
    liveThread(id, { projectId: id }),
    loadLogs(id, { sharedOnly: false }),
    loadFiles(id, { sharedOnly: false }),
    loadTeam(org.id),
    loadJobHours(id),
    loadTaggable(org.id),
    loadComments(id),
    loadSchedules(org.id),
  ]);
  if (!r) notFound();

  /* The office sees every drawing; the shared record only carries ones meant for the client. */
  const people = { people: taggable, me: member.id, boss: member.role === "owner" || member.role === "admin" };
  const photos = r.photos.map((x) => ({ ...x, marks: priv.drawings.get(x.id)?.marks ?? null }));

  const { project, client, quote, totals, invoice } = r;
  const prefs = readPrefs(org.prefs);
  const first = client?.name.split(" ")[0] ?? "the client";
  const today = todayString();
  const approved = quote?.status === "approved";
  const taxed = (quote?.taxRateBps ?? 0) > 0;
  const openDecisions = prefs.decisions ? r.openDecisions : [];
  const blocked = new Map(openDecisions.filter((d) => d.blocksPhaseId).map((d) => [d.blocksPhaseId!, `Waiting: ${d.title}`]));
  const byKind = Object.entries(COST_LABEL).map(([k, label]) => ({ label, amount: priv.costs.filter((c) => c.kind === k).reduce((a, c) => a + c.amountCents, 0) })).filter((x) => x.amount);
  const margin = totals.agreed - priv.spent;
  // Costs from the clock are one line here, so nobody's wage can be read off the list.
  const spentBy = priv.costs.filter((c) => !c.timeEntryId);
  const clocked = priv.costs.filter((c) => c.timeEntryId).reduce((a, c) => a + c.amountCents, 0);
  const finished = hours.filter((h) => h.endedAt);
  const minutes = finished.reduce((a, h) => a + workedMinutes(h), 0);
  const boss = member.role === "owner" || member.role === "admin";
  const crew = [...new Set(finished.map((h) => h.memberName))].map((name) => ({ name, minutes: finished.filter((h) => h.memberName === name).reduce((a, h) => a + workedMinutes(h), 0) })).sort((a, b) => b.minutes - a.minutes);
  const quoteMark = approved ? r.signatures.find((x) => x.quoteId === quote.id) : undefined;
  const marks = new Map(r.signatures.flatMap((x) => (x.changeOrderId ? [[x.changeOrderId, x] as const] : [])));
  const pending = r.changes.filter((c) => c.status === "pending");
  const late = project.status === "active" ? worstLate(r.phases, today) : undefined;
  const tab = (t: string) => `/app/projects/${id}?tab=${t}`;

  /* Money: what's billed, what's paid, and what each section was meant to cost. */
  const sections = quote?.sections.map((x) => ({ id: x.id, title: x.title })) ?? [];
  const money = billingOf(totals.agreed, quote?.taxRateBps ?? 0, r.progressInvoices, r.payments);
  const budgetFor = new Map(priv.budgets.map((b) => [b.sectionId, b.amountCents]));
  const budgetRows = (quote?.sections ?? []).map((x) => ({ id: x.id, title: x.title, price: x.totalCents, budget: budgetFor.get(x.id) ?? null, spent: priv.costs.filter((c) => c.sectionId === x.id).reduce((a, c) => a + c.amountCents, 0) }));
  const planned = priv.budgets.reduce((a, b) => a + b.amountCents, 0);
  const unassigned = priv.costs.filter((c) => !c.sectionId || !sections.some((x) => x.id === c.sectionId)).reduce((a, c) => a + c.amountCents, 0);
  const finalOut = invoice && invoice.status !== "draft";
  const invoiceRow = (i: (typeof r.progressInvoices)[number]): InvoiceRow => {
    const state = i.status === "sent" && i.dueOn && i.dueOn < today ? "late" : i.status;
    return {
      id: i.id,
      label: i.label,
      number: i.number,
      amountCents: i.amountCents,
      state,
      note: i.paidAt ? `paid ${fmtStampDay(i.paidAt)}` : i.status === "rolled" ? "moved to the final bill" : `due ${fmtDay(i.dueOn)}`,
      action: state === "rolled" ? undefined : <><PaperLink icon href={`/app/projects/${id}/print/${i.id}`} label={`Open ${i.number} as a PDF`} />{!finalOut && <InvoiceActions id={i.id} state={state} />}</>,
    };
  };
  const invoiceRows: InvoiceRow[] = [
    ...(quote?.milestones ?? []).flatMap((m) => {
      const sent = r.progressInvoices.find((i) => i.milestoneId === m.id);
      if (sent) return [invoiceRow(sent)];
      if (finalOut) return [];
      return [{ id: m.id, label: m.label, number: null, amountCents: m.amountCents, state: "ready" as const, note: "from the approved quote", action: approved ? <BillMilestone projectId={id} id={m.id} label={m.label} amount={cents(m.amountCents)} first={first} /> : undefined }];
    }),
    ...r.progressInvoices.filter((i) => !i.milestoneId).map(invoiceRow),
  ];
  const overdue = r.progressInvoices.filter((i) => i.status === "sent" && i.dueOn && i.dueOn < today);

  const todoItems = priv.todos.map((t) => ({ id: t.id, title: t.title, punch: t.punch, assigneeId: t.assigneeId, dueOn: t.dueOn, done: Boolean(t.doneAt) }));
  const members = team.map((m) => ({ id: m.id, name: m.name }));
  const waiting = pending.length + openDecisions.length + r.openSelections.length;

  const go = (label: string, href: string) => <Link className="btn btn--outline btn--sm" href={href} replace scroll={false}>{label}</Link>;
  const steps: Step[] = [
    ...(quote?.status === "draft" ? [{ id: "draft", who: "You", tone: "you" as const, title: quote.total ? `Send quote ${quote.number}` : `Price quote ${quote.number}`, detail: quote.total ? `${cents(quote.total)}${taxed ? " with tax" : ""}, ready to go` : "Add a price to each line", action: <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/quote`}>Open quote</Link> }] : []),
    ...(quote && ["sent", "viewed"].includes(quote.status) ? [{ id: "sent", who: first, tone: "wait" as const, title: `Approve the quote for ${cents(quote.total)}`, detail: quote.viewedAt ? `Opened ${fmtStampDay(quote.viewedAt)}` : `Sent ${fmtStampDay(quote.sentAt)}, not opened yet`, action: <NudgeButton projectId={project.id} token={project.clientLinkToken} first={first} reason="quote" /> }] : []),
    ...(late ? [{ id: "late", who: "You", tone: "danger" as const, title: `${late.name} is ${lateLabel(daysLate(late, today))}`, detail: `Was due ${fmtDay(late.endsOn)}`, action: <ActionButton run={setPhaseStatus.bind(null, late.id, "done")} pendingLabel="Saving…">Mark done</ActionButton> }] : []),
    ...overdue.map((i) => ({ id: i.id, who: first, tone: "danger" as const, title: `${i.number} is overdue`, detail: `${cents(i.amountCents)} for ${i.label}, due ${fmtDay(i.dueOn)}`, action: <ActionButton run={markInvoicePaid.bind(null, i.id)} pendingLabel="Saving…">Mark paid</ActionButton> })),
    ...pending.map((c) => ({ id: c.id, who: first, tone: "wait" as const, title: `CO-${c.number} · ${c.title}`, detail: `${cents(c.amountCents, { sign: true })}, sent ${fmtStampDay(c.sentAt)}`, action: go("Open", tab("changes")) })),
    ...r.openSelections.map((x) => ({ id: x.id, who: first, tone: "wait" as const, title: `Pick: ${x.title}`, detail: x.dueOn ? `Needed by ${fmtDay(x.dueOn)}` : `${cents(x.allowanceCents)} allowance`, action: go("Open", tab("changes")) })),
    ...openDecisions.map((d) => ({ id: d.id, who: first, tone: "wait" as const, title: d.title, detail: d.dueOn ? `Needed by ${fmtDay(d.dueOn)}` : "Waiting for an answer", action: go("Open", tab("changes")) })),
    ...(project.status === "active" && r.phases.length > 0 && r.phases.every((x) => x.status === "done") && !finalOut ? [{ id: "close", who: "You", tone: "you" as const, title: "Every phase is done", detail: "Draw up the final bill and close it out", action: <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/bill`}>Final bill</Link> }] : []),
  ];
  const photosOn = (day: string) => (prefs.photos ? photos : []).filter((x) => dayInZone(x.takenAt ?? x.createdAt) === day).slice(0, 6);
  const logEntry = (l: (typeof logs)[number], tools = true) => (
    <LogEntry key={l.id} log={l} tools={tools && <><Link className="icon-btn" href={`/app/projects/${id}/log/${l.id}`} aria-label="Edit log"><IconEdit className="ti" size={14} aria-hidden /></Link><LogTools log={l} /></>}>
      {photosOn(l.day).length > 0 && (
        <div className="log__photos">
          {photosOn(l.day).map((x) => <Shot key={x.id} src={`/api/photos/${x.id}`} alt={x.caption ?? "Site photo"} marks={x.marks} />)}
        </div>
      )}
      {tools && <TeamNotes target={{ kind: "log", id: l.id }} comments={comments.get(l.id) ?? []} team={people} />}
    </LogEntry>
  );
  const logDay = <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/log/new`}><IconNote className="ti" size={14} aria-hidden />Log a day</Link>;
  const upcoming = r.phases.filter((x) => x.status !== "done").slice(0, 4);

  return (
    <>
      {!project.art && member.role !== "viewer" && aiReady() && <DrawArt projectId={id} />}
      <Topbar
        actions={
          <>
            {approved && (
              <Link className="tpill" href={`/app/projects/${id}/bill`} style={{ textDecoration: "none" }}>
                <IconReceipt className="ti" size={16} aria-hidden />Final bill
              </Link>
            )}
            {member.role === "viewer" ? (
              <Link className="tpill" href={`/p/${project.clientLinkToken}`} target="_blank" style={{ textDecoration: "none" }}><IconEye className="ti" size={16} aria-hidden />Preview</Link>
            ) : (
              <Link className="tpill" href={`/app/projects/${id}/client-page`} style={{ textDecoration: "none" }}><IconTemplate className="ti" size={16} aria-hidden />Client page</Link>
            )}
            <CopyLink token={project.clientLinkToken} />
            {approved && !finalOut && <SendChangeDialog projectId={id} clientFirst={first} />}
          </>
        }
      >
        {client ? (
          <Link className="tpill" href={`/app/clients/${client.id}`} style={{ textDecoration: "none" }}><IconHomeFilled className="ti" size={16} aria-hidden />{client.name}</Link>
        ) : (
          <span className="tpill"><IconHomeFilled className="ti" size={16} aria-hidden />{project.name}</span>
        )}
      </Topbar>
      <Page
        lead={
          <JobHero
            scene={artOf(project)}
            icon={<span className="project__icon project__icon--mono" data-color={project.color ?? undefined}><RecordIconPicker kind="project" id={project.id} value={project.icon} label="Job icon" /></span>}
            title={<h1>{project.name}</h1>}
            sub={<>{client && <><Link className="head-link" href={`/app/clients/${client.id}`}>{client.name}</Link>{project.address && " · "}</>}{project.address}</>}
            tools={<><ProjectStatusButton job={{ id: project.id, name: project.name, status: project.status, token: project.clientLinkToken }} /><EditJobButton id={project.id} /><JobMoreButton job={{ id: project.id, name: project.name, status: project.status, token: project.clientLinkToken }} /></>}
            badges={waiting > 0 && <span className="badge badge--wait">{waiting} waiting on {first}</span>}
            facts={[
              { label: approved ? "Agreed total" : "Quoted", value: cents(approved ? totals.agreed : (quote?.subtotal ?? 0)), note: approved ? (totals.approved.length ? `${cents(totals.extras, { sign: true })} from ${totals.approved.length} change${totals.approved.length === 1 ? "" : "s"}` : taxed ? "before tax, no changes" : "no changes") : taxed ? "before tax, not approved yet" : "not approved yet", href: tab(approved ? "changes" : "quote") },
              { label: "Paid", value: cents(money.paid), note: approved ? (money.open ? `${cents(money.open)} billed and unpaid` : `of ${cents(money.total)}${taxed ? " with tax" : ""}`) : "starts after approval", bar: money.total ? (money.paid / money.total) * 100 : 0, tone: overdue.length ? "danger" as const : undefined, href: tab("money") },
              ...(prefs.costs ? [{ label: "Spent", lock: <IconLockFilled size={11} aria-label="Only you" />, value: cents(priv.spent), note: planned ? (priv.spent > planned ? `${cents(priv.spent - planned)} over budget` : `of ${cents(planned)} budget`) : approved ? "no budget set" : "private to you", bar: planned ? (priv.spent / planned) * 100 : 0, tone: planned && priv.spent > planned ? "danger" as const : undefined, href: tab("money") }] : []),
              { label: "Progress", value: `${r.progress}%`, note: r.current ? r.current.name : r.next ? `next: ${r.next.name}` : r.phases.length ? "every phase done" : "no phases yet", bar: r.progress, href: tab("schedule") },
              { label: "Finish", value: project.finishesOn ? fmtDay(project.finishesOn) : "Not set", note: late ? `${late.name} is ${lateLabel(daysLate(late, today))}` : totals.days ? `${totals.days > 0 ? "+" : ""}${totals.days} day${Math.abs(totals.days) === 1 ? "" : "s"} from changes` : project.startsOn ? `started ${fmtDay(project.startsOn)}` : "add dates in details", tone: late ? "danger" as const : undefined, href: tab("schedule") },
            ]}
          />
        }
      >
        <ProjectTabs
            hide={[...(prefs.photos ? [] : (["photos"] as const)), ...(prefs.messages ? [] : (["messages"] as const))]}
            panels={{
              overview: (
                <div className="job-cols">
                  <div className="job-col">
                    <section className="card">
                      <div className="panel__head"><h3>Next on this job</h3></div>
                      <NextSteps steps={steps} empty={`Nothing is waiting on you or ${first}.`} />
                    </section>
                    <section className="card">
                      <TodoList projectId={id} team={people} comments={comments} items={todoItems.filter((t) => !t.punch)} members={members} today={today} punch={false} aside={<span className="private-tag"><IconLockFilled className="ti" size={12} aria-hidden />Team only</span>} />
                    </section>
                    <section className="card">
                      <TodoList projectId={id} team={people} comments={comments} items={todoItems.filter((t) => t.punch)} members={members} today={today} punch info="What's left to fix before handover" />
                    </section>
                  </div>
                  <div className="job-col">
                    <section className="card">
                      <div className="panel__head"><h3>Coming up</h3><span className="spacer" />{go("Schedule", tab("schedule"))}</div>
                      {upcoming.length ? (
                        <ol className="soon">
                          {upcoming.map((x) => <li key={x.id} data-s={x.status}><span className="truncate">{x.name}</span><span className="t-caption muted">{fmtDay(x.startsOn)} – {fmtDay(x.endsOn)}</span></li>)}
                        </ol>
                      ) : <p className="next__clear">{r.phases.length ? "Every phase is done." : "Add phases on the Schedule tab and they show up here."}</p>}
                    </section>
                    <section className="card">
                      <div className="panel__head"><h3>Latest on site</h3><span className="spacer" />{logDay}</div>
                      {logs[0] ? logEntry(logs[0], false) : <p className="next__clear">Log each day in a minute: who was there, what got done, what held it up.</p>}
                    </section>
                    <section className="card private-card">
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
                    </section>
                  </div>
                </div>
              ),
              quote: (
                <section className="card card--stack">
                  <div className="panel__head" style={{ paddingBottom: 12 }}>
                    <h3>Quote</h3>
                    <span className="spacer" />
                    {quote && <QuoteBadge status={quote.status} />}
                    {quote && !approved && (
                      <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/quote`}><IconEdit className="ti" size={14} aria-hidden />Edit quote</Link>
                    )}
                    {approved && <span className="t-caption muted">Approved by {first} {fmtStampDay(quote.approvedAt)}</span>}
                  </div>
                  {quoteMark && <div className="signed--row"><SignatureMark mark={quoteMark} /></div>}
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
                      <span className="t-ui">Quote total</span><span className="muted">{taxed && `Tax (${quote.taxRateBps / 100}%) ${cents(quote.tax)}`}</span><span /><span className="t-ui">{cents(quote.total)}</span>
                    </div>
                  )}
                </section>
              ),
              schedule: (
                <section className="card">
                  <div className="panel__head sched-head">
                    <h3>Schedule</h3><span className="spacer" />
                    {r.phases.some((x) => x.startsOn) && <KeepScheduleDialog projectId={id} name={project.name} />}
                    <ReadyScheduleDialog projectId={id} fit={{ plan: aiReady() && member.role !== "viewer" && Boolean(quote?.sections.some((x) => x.items.length)), closest: closestReady([project.name, ...(quote?.sections ?? []).flatMap((x) => [x.title, ...x.items.map((i) => i.description)])].join(" ")) }} saved={savedSchedules} first={first} have={r.phases.length} defaultStart={r.phases.length ? nextWorkday(r.phases.reduce((m, x) => ((x.endsOn ?? x.startsOn ?? m) > m ? (x.endsOn ?? x.startsOn)! : m), today)) : (project.startsOn ?? today)} />
                    <AddPhaseDialog projectId={id} defaultStart={r.phases.at(-1)?.endsOn ?? project.startsOn ?? todayString()} />
                  </div>
                  <ScheduleBoard editable shadeWeekends={!prefs.weekends} projects={[{ id, name: project.name, live: project.status === "active", phases: r.phases.map((p) => ({ id: p.id, name: p.name, startsOn: p.startsOn, endsOn: p.endsOn, status: p.status, waiting: blocked.get(p.id)?.replace(/^Waiting: /, "") })) }]} />
                </section>
              ),
              photos: (
                <section className="card">
                  <div className="panel__head"><h3>Progress photos</h3><InfoTip>Posted photos show on the client link</InfoTip><span className="spacer" /></div>
                  <div className="panel__body stack" style={{ gap: 20 }}>
                    <PhotoForm projectId={id} phases={r.phases.map((p) => ({ id: p.id, name: p.name }))} />
                    <PhotoGrid office={{ first, team: people, comments, shared: [...priv.drawings.values()].flatMap((d) => (d.shared ? [d.id] : [])) }} photos={photos} phases={new Map(r.phases.map((p) => [p.id, p.name]))} editable empty="No photos yet. Clients like seeing progress, so post a few from site." />
                  </div>
                </section>
              ),
              changes: (
                <div className="stack" style={{ gap: 12 }}>
                  {!approved && <div className="card card__pad t-label muted">Changes start once {first} approves the quote. Until then, edit the quote itself.</div>}
                  {pending.map((c) => (
                    <ChangeCard key={c.id} change={c} agreed={totals.agreed} actions={<><WithdrawChange id={c.id} /><NudgeButton projectId={project.id} token={project.clientLinkToken} first={first} reason="change" /></>} />
                  ))}
                  {approved && pending.length === 0 && <div className="card card__pad t-label muted">No changes waiting on {first}.</div>}
                  <SelectionsCard settled={Boolean(finalOut)} taxed={taxed} selections={r.selections} changes={r.changes} approved={approved} projectId={id} first={first} />
                  {prefs.decisions && <div className="card">
                    <div className="panel__head" style={{ paddingBottom: 4 }}>
                      <h3>Questions</h3><span className="spacer" />
                      <AskDecisionDialog projectId={id} clientFirst={first} phases={r.phases.map((p) => ({ id: p.id, name: p.name }))} />
                    </div>
                    {r.decisions.length === 0 ? (
                      <div className="panel__body t-label muted">For choices that don&apos;t change the price, like a grout colour. Each answer is saved with the time.</div>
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
                    <History changes={r.changes} marks={marks} />
                  </div>
                </div>
              ),
              money: (
                <div className="job-cols">
                  <div className="job-col">
                    <section className="card">
                      <div className="panel__head"><h3>Invoices</h3><span className="spacer" />{approved && !finalOut && money.left > 0 && <BillCustomDialog taxed={taxed} projectId={id} first={first} />}</div>
                      {invoiceRows.length ? <InvoiceRows rows={invoiceRows} /> : <p className="next__clear">{finalOut ? "Everything went out on the final bill." : "Send the quote and its payment schedule shows up here, ready to bill."}</p>}
                      <div className="invs__foot">
                        <span>{finalOut ? `Final bill ${invoice.number} is ${invoice.status}` : approved ? `${cents(money.left)} still to bill${taxed ? ", tax included" : ""}` : `Billing opens once ${first} approves the quote`}</span>
                        <span className="spacer" />
                        {approved && <Link className="btn btn--outline btn--sm" href={`/app/projects/${id}/bill`}>{finalOut ? "Open final bill" : "Final bill"}</Link>}
                      </div>
                    </section>
                    {prefs.costs && <section className="card private-card">
                      <div className="panel__head"><h3>Budget and actual</h3><span className="spacer" /><span className="private-tag"><IconLockFilled className="ti" size={12} aria-hidden />Team only</span>{approved && <BudgetDialog projectId={id} sections={budgetRows.map((b) => ({ id: b.id, title: b.title, price: cents(b.price), budget: b.budget === null ? "" : (b.budget / 100).toFixed(2).replace(/\.00$/, "") }))} />}</div>
                      {approved ? <BudgetTable rows={budgetRows} unassigned={unassigned} /> : <p className="next__clear">Set what you plan to spend per section once the quote is approved.</p>}
                    </section>}
                  </div>
                  <div className="job-col">
                    <div className="card">
                      <div className="panel__head"><h3>Agreed total</h3><span className="spacer" /><span className="t-caption muted">{first} sees this</span></div>
                      <Ledger totals={totals} approvedAt={quote?.approvedAt ?? null} taxRateBps={quote?.taxRateBps} />
                    </div>
                    {(prefs.clock || minutes > 0) && prefs.costs && <div className="card private-card">
                      <div className="panel__head"><h3>Hours</h3><span className="spacer" /><Link className="btn btn--outline btn--sm" href="/app/hours">{boss ? "All hours" : "My hours"}</Link></div>
                      {minutes === 0 ? <p className="next__clear">Hours your crew clocks on this job add up here.</p> : (
                        <div className="ledger">
                          {boss && crew.map((c) => <div key={c.name} className="ledger__row"><span className="truncate">{c.name}</span><b>{fmtMinutes(c.minutes)}</b></div>)}
                          <div className="ledger__total"><span className="t-ui">Worked so far</span><span className="t-heading num" style={{ marginLeft: "auto" }}>{fmtMinutes(minutes)}</span></div>
                          {boss && finished.some((h) => h.hourlyCostCents === null) && <div className="ledger__row"><Link className="head-link" href="/app/settings/team">Set hourly costs to count these</Link></div>}
                        </div>
                      )}
                    </div>}
                    <div className="card">
                      <div className="panel__head"><h3>Payments</h3><span className="spacer" />{approved && <RecordPaymentDialog projectId={id} />}</div>
                      <div className="ledger">
                        {r.payments.length === 0 && <div className="ledger__row"><span className="muted">No payments yet</span></div>}
                        {r.payments.map((x) => <div key={x.id} className="ledger__row"><span className="truncate">{x.label}</span><span className="t-caption muted">{fmtDay(x.receivedOn)}</span><b>{cents(x.amountCents)}</b></div>)}
                      </div>
                    </div>
                    {prefs.costs && <div className="card card--stack private-card">
                      <div className="panel__head" style={{ paddingBottom: 12 }}><h3>Job costs</h3><span className="spacer" /><AddReceiptButton projectId={id} /></div>
                      <div className="ledger">
                {byKind.map((k) => <div key={k.label} className="ledger__row"><span>{k.label}</span><b>{cents(k.amount)}</b></div>)}
                <div className="ledger__total"><span className="t-ui">Spent to date</span><span className="t-heading num" style={{ marginLeft: "auto" }}>{cents(priv.spent)}</span></div>
                {totals.agreed > 0 && (
                  <div className="ledger__row"><span className="muted">Projected margin</span><b className={`delta ${margin >= 0 ? "delta--up" : "delta--down"}`}>{cents(margin)} · {Math.round((margin / totals.agreed) * 100)}%</b></div>
                )}
              </div>
                      <div className="panel__body">
                <div className="stack" style={{ gap: 2, margin: "0 -8px" }}>
                  {priv.costs.length === 0 && <span className="t-caption muted" style={{ padding: "4px 8px" }}>Costs and receipts you add stay private.</span>}
                  {clocked > 0 && <div className="srow"><IconClock className="ti" size={16} aria-hidden /><span className="srow__label">Clocked hours</span><span className="srow__meta">{fmtMinutes(minutes)} · {cents(clocked, { exact: true })}</span></div>}
                  {spentBy.map((c) => (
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
                      {sections.length > 0 && approved && <CostSection key={c.sectionId ?? "none"} costId={c.id} value={c.sectionId} sections={sections} />}
                      <DeleteCost id={c.id} />
                    </div>
                  ))}
                </div>
                      </div>
                    </div>}
                  </div>
                </div>
              ),
              log: (
                <section className="card">
                  <div className="panel__head"><h3>Daily log</h3><span className="spacer" />{logDay}</div>
                  {logs.length ? <div className="logs">{logs.map((l) => logEntry(l))}</div> : (
                    <div className="empty"><EmptyArt scene="site" /><p>A minute at the end of the day: who was there, what got done, what held it up. If anyone asks later, it&apos;s written down.</p></div>
                  )}
                </section>
              ),
              files: (
                <section className="card">
                  <div className="panel__head"><h3>Files</h3><InfoTip>Contracts, drawings, permits and warranties</InfoTip><span className="spacer" /></div>
                  <div className="panel__body stack" style={{ gap: 16 }}>
                    <FileDrop projectId={id} />
                    {files.length ? <FileList files={files} tools={(f) => <FileTools key={String(f.shared)} id={f.id} shared={Boolean(f.shared)} />} /> : <div className="pgrid-empty"><EmptyArt scene="street" /><span>No files yet. Add the signed contract so it stays with the job.</span></div>}
                  </div>
                </section>
              ),
              messages: (
                <section className="card thread-card">
                  <div className="panel__head thread-card__head"><h3>Messages with {first}</h3><span className="t-caption muted">{first} sees this thread on their client link</span></div>
                  <ProjectThread projectId={id} items={thread} clientFirst={first} live={live} />
                </section>
              ),
            }}
        />
      </Page>
    </>
  );
}
