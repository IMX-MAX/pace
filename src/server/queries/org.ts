import "server-only";
import { todayString } from "@/lib/dates";
import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { readPrefs } from "@/content/preferences";
import { getDb, schema } from "@/db";
import { agreedTotals, progressOf, taxOn } from "../totals";

const { organizations, projects, clients, phases, quotes, quoteSections, quoteLineItems, changeOrders, decisions, selections, todos, progressInvoices, dailyLogs, invoices, invoiceLines, payments } = schema;

export type Phase = typeof phases.$inferSelect;
export type ChangeOrder = typeof changeOrders.$inferSelect;
export type Decision = typeof decisions.$inferSelect;

/** Everything the dashboard, quotes list, schedule and sidebar read, in two round trips. */
export const loadOrg = cache(async (orgId: string) => {
  const db = getDb();
  const rows = await db
    .select({ project: projects, client: clients, prefs: organizations.prefs })
    .from(projects)
    .innerJoin(organizations, eq(organizations.id, projects.organizationId))
    .leftJoin(clients, eq(clients.id, projects.clientId))
    .where(and(eq(projects.organizationId, orgId), ne(projects.status, "archived")))
    .orderBy(desc(projects.updatedAt));
  const ids = rows.map((r) => r.project.id);
  if (!ids.length) return [];

  const [phaseRows, quoteRows, sums, changeRows, decisionRows, selectionRows, todoRows, dueRows, loggedRows, billRows, paidRows] = await Promise.all([
    db.select().from(phases).where(inArray(phases.projectId, ids)).orderBy(asc(phases.position)),
    db.select().from(quotes).where(inArray(quotes.projectId, ids)).orderBy(desc(quotes.createdAt)),
    db
      .select({ quoteId: quotes.id, subtotal: sql<number>`coalesce(sum(round(${quoteLineItems.quantity} * ${quoteLineItems.unitPriceCents})), 0)::int` })
      .from(quoteLineItems)
      .innerJoin(quoteSections, eq(quoteSections.id, quoteLineItems.sectionId))
      .innerJoin(quotes, eq(quotes.id, quoteSections.quoteId))
      .where(inArray(quotes.projectId, ids))
      .groupBy(quotes.id),
    db.select().from(changeOrders).where(inArray(changeOrders.projectId, ids)).orderBy(asc(changeOrders.number)),
    db.select().from(decisions).where(and(inArray(decisions.projectId, ids), isNull(decisions.decidedAt))).orderBy(asc(decisions.createdAt)),
    db.select().from(selections).where(and(inArray(selections.projectId, ids), isNull(selections.decidedAt))).orderBy(asc(selections.createdAt)),
    db.select().from(todos).where(and(inArray(todos.projectId, ids), isNull(todos.doneAt))).orderBy(sql`${todos.dueOn} asc nulls last`, asc(todos.createdAt)),
    db.select().from(progressInvoices).where(and(inArray(progressInvoices.projectId, ids), eq(progressInvoices.status, "sent"))).orderBy(asc(progressInvoices.dueOn)),
    db.select({ projectId: dailyLogs.projectId }).from(dailyLogs).where(and(inArray(dailyLogs.projectId, ids), eq(dailyLogs.day, todayString()))),
    db
      .select({ projectId: invoices.projectId, number: invoices.number, taxRateBps: invoices.taxRateBps, subtotal: sql<number>`coalesce(sum(${invoiceLines.amountCents}), 0)::int` })
      .from(invoices)
      .leftJoin(invoiceLines, eq(invoiceLines.invoiceId, invoices.id))
      .where(and(inArray(invoices.projectId, ids), ne(invoices.status, "draft")))
      .groupBy(invoices.id),
    db.select({ projectId: payments.projectId, cents: sql<number>`sum(${payments.amountCents})::int` }).from(payments).where(inArray(payments.projectId, ids)).groupBy(payments.projectId),
  ]);
  const subtotal = new Map(sums.map((s) => [s.quoteId, Number(s.subtotal)]));

  // Questions a workspace has turned off stay saved but wait on nobody.
  const asked = readPrefs(rows[0].prefs).decisions ? decisionRows : [];

  return rows.map(({ project, client }) => {
    const ps = phaseRows.filter((p) => p.projectId === project.id);
    const quoteRow = quoteRows.find((q) => q.projectId === project.id) ?? null;
    const changes = changeRows.filter((c) => c.projectId === project.id);
    const open = asked.filter((d) => d.projectId === project.id);
    const picks = selectionRows.filter((d) => d.projectId === project.id);
    const quoteSubtotal = quoteRow ? (subtotal.get(quoteRow.id) ?? 0) : 0;
    const totals = agreedTotals(quoteRow?.status === "approved" ? quoteSubtotal : 0, changes);
    const current = ps.find((p) => p.status === "active") ?? null;
    const next = ps.find((p) => p.status === "next") ?? ps.find((p) => p.status === "todo") ?? null;
    const paid = Number(paidRows.find((p) => p.projectId === project.id)?.cents ?? 0);
    const bill = billRows.find((b) => b.projectId === project.id);
    const billed = bill ? Number(bill.subtotal) + taxOn(Number(bill.subtotal), bill.taxRateBps) : 0;
    return {
      project,
      client,
      phases: ps,
      paid,
      /** The final bill, once it's sent, and what's left on it after every payment. */
      finalBill: bill ? { number: bill.number, total: billed, taxed: bill.taxRateBps > 0, left: Math.max(0, billed - paid) } : null,
      progress: progressOf(ps),
      current,
      next,
      quote: quoteRow && { ...quoteRow, subtotal: quoteSubtotal, total: quoteSubtotal + taxOn(quoteSubtotal, quoteRow.taxRateBps) },
      changes,
      totals,
      openDecisions: open,
      openSelections: picks,
      openTodos: todoRows.filter((t) => t.projectId === project.id),
      unpaid: dueRows.filter((i) => i.projectId === project.id),
      loggedToday: loggedRows.some((l) => l.projectId === project.id),
      waitingOnClient: open.length + picks.length + totals.pending.length,
    };
  });
});

export type Job = Awaited<ReturnType<typeof loadOrg>>[number];

export const clientFirstName = (job: Pick<Job, "client">) => job.client?.name.split(" ")[0] ?? "your client";
export const jobLabel = (job: Pick<Job, "project" | "client">) =>
  job.client ? `${job.client.name.split(" ").at(-1)} · ${job.project.name}` : job.project.name;

/** Archived jobs, kept off every other list. */
export const loadArchived = cache(async (orgId: string) =>
  getDb()
    .select({ project: projects, client: clients })
    .from(projects)
    .leftJoin(clients, eq(clients.id, projects.clientId))
    .where(and(eq(projects.organizationId, orgId), eq(projects.status, "archived")))
    .orderBy(desc(projects.updatedAt)),
);
