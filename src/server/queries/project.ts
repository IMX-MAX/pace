import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { lineTotal } from "@/lib/money";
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
  const [[row], quote, phases, photos, changes, decisions, [invoice], payments] = await Promise.all([
    db.select({ project: s.projects, client: s.clients }).from(s.projects).leftJoin(s.clients, eq(s.clients.id, s.projects.clientId)).where(eq(s.projects.id, projectId)).limit(1),
    loadQuote(projectId),
    db.select().from(s.phases).where(eq(s.phases.projectId, projectId)).orderBy(asc(s.phases.position)),
    db
      .select({ id: s.photos.id, caption: s.photos.caption, takenAt: s.photos.takenAt, createdAt: s.photos.createdAt, phaseId: s.photos.phaseId })
      .from(s.photos)
      .where(eq(s.photos.projectId, projectId))
      .orderBy(desc(s.photos.createdAt)),
    db.select().from(s.changeOrders).where(eq(s.changeOrders.projectId, projectId)).orderBy(asc(s.changeOrders.number)),
    db.select().from(s.decisions).where(eq(s.decisions.projectId, projectId)).orderBy(asc(s.decisions.createdAt)),
    db.select().from(s.invoices).where(eq(s.invoices.projectId, projectId)).limit(1),
    db.select().from(s.payments).where(eq(s.payments.projectId, projectId)).orderBy(asc(s.payments.receivedOn)),
  ]);
  if (!row) return null;
  const lines = invoice
    ? await db.select().from(s.invoiceLines).where(eq(s.invoiceLines.invoiceId, invoice.id)).orderBy(asc(s.invoiceLines.position))
    : [];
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
    totals: agreedTotals(approvedQuote?.subtotal ?? 0, changes),
    invoice: invoice ? { ...invoice, lines } : null,
    payments,
  };
}

export type SharedRecord = NonNullable<Awaited<ReturnType<typeof loadSharedRecord>>>;

/** Contractor-only: costs, receipts and notes. Never call this from the client link. */
export async function loadPrivateRecord(projectId: string) {
  const db = getDb();
  const [costs, notes] = await Promise.all([
    db.select().from(s.jobCosts).where(eq(s.jobCosts.projectId, projectId)).orderBy(desc(s.jobCosts.incurredOn), desc(s.jobCosts.createdAt)),
    db.select().from(s.internalNotes).where(eq(s.internalNotes.projectId, projectId)).orderBy(desc(s.internalNotes.createdAt)),
  ]);
  return { costs, notes, spent: costs.reduce((a, c) => a + c.amountCents, 0) };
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
