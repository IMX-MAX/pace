import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Marks } from "@/lib/marks";
import { lineTotal } from "@/lib/money";
import { loadSignatures } from "../signing";
import { agreedTotals, progressOf, sumItems, taxOn } from "../totals";

const s = schema;

export async function loadQuote(projectId: string) {
  const db = getDb();
  const [quote] = await db.select().from(s.quotes).where(eq(s.quotes.projectId, projectId)).orderBy(desc(s.quotes.createdAt)).limit(1);
  if (!quote) return null;
  const sections = await db.select().from(s.quoteSections).where(eq(s.quoteSections.quoteId, quote.id)).orderBy(asc(s.quoteSections.position));
  const [items, milestones] = await Promise.all([
    sections.length
      ? db.select().from(s.quoteLineItems).where(inArray(s.quoteLineItems.sectionId, sections.map((x) => x.id))).orderBy(asc(s.quoteLineItems.position))
      : Promise.resolve([]),
    db.select().from(s.paymentMilestones).where(eq(s.paymentMilestones.quoteId, quote.id)).orderBy(asc(s.paymentMilestones.position)),
  ]);
  const withItems = sections.map((sec) => {
    const lines = items.filter((i) => i.sectionId === sec.id).map((i) => ({ ...i, totalCents: lineTotal(i.quantity, i.unitPriceCents) }));
    return { ...sec, items: lines, totalCents: sumItems(lines) };
  });
  const subtotal = withItems.reduce((a, x) => a + x.totalCents, 0);
  const tax = taxOn(subtotal, quote.taxRateBps);
  return { ...quote, sections: withItems, milestones, subtotal, tax, total: subtotal + tax };
}

export type QuoteRecord = NonNullable<Awaited<ReturnType<typeof loadQuote>>>;

/** The shared record: what both the contractor and the client can see. */
export async function loadSharedRecord(projectId: string) {
  const db = getDb();
  const [[row], quote, phases, photos, changes, decisions, [invoice], payments, progressInvoices, picks, options, signatures] = await Promise.all([
    db.select({ project: s.projects, client: s.clients }).from(s.projects).leftJoin(s.clients, eq(s.clients.id, s.projects.clientId)).where(eq(s.projects.id, projectId)).limit(1),
    loadQuote(projectId),
    db.select().from(s.phases).where(eq(s.phases.projectId, projectId)).orderBy(asc(s.phases.position)),
    db
      .select({ id: s.photos.id, caption: s.photos.caption, takenAt: s.photos.takenAt, createdAt: s.photos.createdAt, phaseId: s.photos.phaseId, /* Only a drawing meant for the client; loadPrivateRecord has the rest. */ marks: sql<Marks | null>`case when ${s.photos.marksShared} then ${s.photos.marks} end` })
      .from(s.photos)
      .where(eq(s.photos.projectId, projectId))
      .orderBy(desc(s.photos.createdAt)),
    db.select().from(s.changeOrders).where(eq(s.changeOrders.projectId, projectId)).orderBy(asc(s.changeOrders.number)),
    db.select().from(s.decisions).where(eq(s.decisions.projectId, projectId)).orderBy(asc(s.decisions.createdAt)),
    db.select().from(s.invoices).where(eq(s.invoices.projectId, projectId)).limit(1),
    db.select().from(s.payments).where(eq(s.payments.projectId, projectId)).orderBy(asc(s.payments.receivedOn)),
    db.select().from(s.progressInvoices).where(eq(s.progressInvoices.projectId, projectId)).orderBy(asc(s.progressInvoices.sentAt)),
    db.select().from(s.selections).where(eq(s.selections.projectId, projectId)).orderBy(asc(s.selections.createdAt)),
    db
      .select({ id: s.selectionOptions.id, selectionId: s.selectionOptions.selectionId, name: s.selectionOptions.name, priceCents: s.selectionOptions.priceCents, url: s.selectionOptions.url, picture: sql<boolean>`${s.selectionOptions.imageData} is not null` })
      .from(s.selectionOptions)
      .innerJoin(s.selections, eq(s.selections.id, s.selectionOptions.selectionId))
      .where(eq(s.selections.projectId, projectId))
      .orderBy(asc(s.selectionOptions.position)),
    loadSignatures(projectId),
  ]);
  if (!row) return null;
  const lines = invoice
    ? await db.select().from(s.invoiceLines).where(eq(s.invoiceLines.invoiceId, invoice.id)).orderBy(asc(s.invoiceLines.position))
    : [];
  const selections = picks.map((p) => ({ ...p, options: options.filter((o) => o.selectionId === p.id) }));
  const approvedQuote = quote?.status === "approved" ? quote : null;
  return {
    ...row,
    quote,
    phases,
    progress: progressOf(phases),
    current: phases.find((p) => p.status === "active") ?? null,
    next: phases.find((p) => p.status === "next") ?? phases.find((p) => p.status === "todo") ?? null,
    photos,
    changes,
    decisions,
    openDecisions: decisions.filter((d) => !d.decidedAt),
    selections,
    openSelections: selections.filter((x) => !x.decidedAt),
    progressInvoices,
    totals: agreedTotals(approvedQuote?.subtotal ?? 0, changes),
    invoice: invoice ? { ...invoice, lines } : null,
    payments,
    signatures,
  };
}

export type SharedRecord = NonNullable<Awaited<ReturnType<typeof loadSharedRecord>>>;

/** Contractor-only: costs, receipts and notes. Never call this from the client link. */
export async function loadPrivateRecord(projectId: string) {
  const db = getDb();
  const [costs, notes, todos, budgets, drawn] = await Promise.all([
    db.select().from(s.jobCosts).where(eq(s.jobCosts.projectId, projectId)).orderBy(desc(s.jobCosts.incurredOn), desc(s.jobCosts.createdAt)),
    db.select().from(s.internalNotes).where(eq(s.internalNotes.projectId, projectId)).orderBy(desc(s.internalNotes.createdAt)),
    db.select().from(s.todos).where(eq(s.todos.projectId, projectId)).orderBy(sql`${s.todos.dueOn} asc nulls last`, asc(s.todos.createdAt)),
    db.select().from(s.sectionBudgets).where(eq(s.sectionBudgets.projectId, projectId)),
    db.select({ id: s.photos.id, marks: s.photos.marks, shared: s.photos.marksShared }).from(s.photos).where(and(eq(s.photos.projectId, projectId), isNotNull(s.photos.marks))),
  ]);
  return { costs, notes, todos, budgets, drawings: new Map(drawn.map((d) => [d.id, d])), spent: costs.reduce((a, c) => a + c.amountCents, 0) };
}

/** Daily logs, newest first. The client link must ask for shared ones only. */
export async function loadLogs(projectId: string, { sharedOnly }: { sharedOnly: boolean }) {
  return getDb()
    .select({ id: s.dailyLogs.id, day: s.dailyLogs.day, crew: s.dailyLogs.crew, weather: s.dailyLogs.weather, work: s.dailyLogs.work, delays: s.dailyLogs.delays, shared: s.dailyLogs.shared, author: s.members.name })
    .from(s.dailyLogs)
    .leftJoin(s.members, eq(s.members.id, s.dailyLogs.authorId))
    .where(and(eq(s.dailyLogs.projectId, projectId), sharedOnly ? eq(s.dailyLogs.shared, true) : undefined))
    .orderBy(desc(s.dailyLogs.day), desc(s.dailyLogs.createdAt));
}
export type DailyLog = Awaited<ReturnType<typeof loadLogs>>[number];

/** File details without their contents. The client link must ask for shared ones only. */
export async function loadFiles(projectId: string, { sharedOnly }: { sharedOnly: boolean }) {
  return getDb()
    .select({ id: s.projectFiles.id, name: s.projectFiles.name, kind: s.projectFiles.kind, sizeBytes: s.projectFiles.sizeBytes, shared: s.projectFiles.shared, createdAt: s.projectFiles.createdAt })
    .from(s.projectFiles)
    .where(and(eq(s.projectFiles.projectId, projectId), sharedOnly ? eq(s.projectFiles.shared, true) : undefined))
    .orderBy(desc(s.projectFiles.createdAt));
}
export type JobFile = Awaited<ReturnType<typeof loadFiles>>[number];

/** A client page that isn't published yet. Only for the contractor's own preview. */
export async function loadPageDraft(projectId: string) {
  const [row] = await getDb().select({ draft: s.projects.clientPageDraft }).from(s.projects).where(eq(s.projects.id, projectId)).limit(1);
  return row?.draft ?? null;
}

export async function projectInOrg(orgId: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const [p] = await getDb()
    .select({ id: s.projects.id })
    .from(s.projects)
    .where(and(eq(s.projects.id, projectId), eq(s.projects.organizationId, orgId)))
    .limit(1);
  return p ?? null;
}

/** The schedules this company saved from its own jobs. */
export async function loadSchedules(orgId: string) {
  return getDb().select({ id: s.scheduleTemplates.id, name: s.scheduleTemplates.name, steps: s.scheduleTemplates.steps }).from(s.scheduleTemplates).where(eq(s.scheduleTemplates.organizationId, orgId)).orderBy(desc(s.scheduleTemplates.createdAt));
}
