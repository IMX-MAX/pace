"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { addDays, fmtDay, todayString } from "@/lib/dates";
import { cents } from "@/lib/money";
import { sendClientPortalEmail } from "@/server/email";
import { thankForPayment } from "@/server/payment-email";
import { day, money, requiredText } from "@/server/form";
import { nextInvoiceNumber } from "@/server/invoice-number";
import { loadSharedRecord } from "@/server/queries/project";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";
import { billingOf } from "@/server/totals";

const DUE_DAYS = 7;

async function send(projectId: string, make: (r: NonNullable<Awaited<ReturnType<typeof loadSharedRecord>>>) => { label: string; amountCents: number; milestoneId?: string; dueOn?: string | null }) {
  const { project, org, member } = await projectForAction(projectId);
  const record = await loadSharedRecord(project.id);
  if (!record?.quote || record.quote.status !== "approved") throw new UserError("Invoices start once the client approves the quote.");
  if (record.invoice && record.invoice.status !== "draft") throw new UserError("The final bill is already out. Record payments against that instead.");
  const next = make(record);
  if (next.amountCents <= 0) throw new UserError("An invoice needs an amount.");
  const { left } = billingOf(record.totals.agreed, record.quote.taxRateBps, record.progressInvoices, record.payments);
  if (next.amountCents > left) throw new UserError(left > 0 ? `Only ${cents(left)} of the agreed total is left to bill.` : "The whole agreed total is already billed or paid.");
  const number = await nextInvoiceNumber(org.id);
  const dueOn = next.dueOn ?? addDays(todayString(), DUE_DAYS);
  const [row] = await getDb()
    .insert(schema.progressInvoices)
    .values({ projectId: project.id, number, label: next.label, amountCents: next.amountCents, milestoneId: next.milestoneId ?? null, dueOn })
    .onConflictDoNothing({ target: schema.progressInvoices.milestoneId })
    .returning({ id: schema.progressInvoices.id });
  if (!row) throw new UserError("This payment was already billed. Refresh to see it.");
  const amount = cents(next.amountCents);
  const dueLabel = fmtDay(dueOn);
  const emailed = record.client?.email
    ? await sendClientPortalEmail({
        kind: "invoice_sent",
        to: record.client.email,
        clientName: record.client.name,
        org,
        replyTo: org.email ?? member.email,
        projectName: project.name,
        subject: `Bill ${number} for ${project.name}: ${amount}`,
        heading: "Your next payment is ready.",
        body: `This bill is for ${next.label}. It's due ${dueLabel}.`,
        title: next.label,
        number,
        ctaLabel: "See the bill",
        token: project.clientLinkToken,
        amount,
        dueOn: dueLabel,
      })
    : false;
  refreshRecord(project.clientLinkToken);
  return { emailed };
}

/** Bills one payment from the quote's schedule. */
export async function billMilestone(projectId: string, milestoneId: string): Promise<ActionResult> {
  const result = await attempt("billMilestone", () =>
    send(projectId, (r) => {
      const m = r.quote!.milestones.find((x) => x.id === milestoneId);
      if (!m) throw new UserError("That payment isn't on the quote anymore.");
      return { label: m.label, amountCents: m.amountCents, milestoneId: m.id };
    }),
  );
  return result.ok ? { ok: true, data: undefined, message: result.data.emailed ? "Invoice emailed to client" : "Invoice is on the client link" } : result;
}

export async function billCustom(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("billCustom", () =>
    send(String(form.get("projectId") ?? ""), () => ({
      label: requiredText(form, "label", { label: "what this invoice is for", max: 80 }),
      amountCents: money(form, "amount", { label: "the amount" }),
      dueOn: day(form, "dueOn", { label: "the due date" }),
    })),
  );
  return result.ok ? { ok: true, data: undefined, message: result.data.emailed ? "Invoice emailed to client" : "Invoice is on the client link" } : result;
}

async function owned(id: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ invoice: schema.progressInvoices, token: schema.projects.clientLinkToken, final: schema.invoices.status })
    .from(schema.progressInvoices)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.progressInvoices.projectId))
    .leftJoin(schema.invoices, eq(schema.invoices.projectId, schema.projects.id))
    .where(and(eq(schema.progressInvoices.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That invoice doesn't exist anymore.");
  if (row.invoice.status === "rolled" || (row.final && row.final !== "draft")) throw new UserError("The final bill is out, so earlier invoices are locked. Record payments on the final bill.");
  return row;
}

/** Marks an invoice paid and records the money, so the final bill already has it. */
export async function markInvoicePaid(id: string): Promise<ActionResult> {
  return attempt(
    "markInvoicePaid",
    async () => {
      const { invoice, token } = await owned(id);
      const db = getDb();
      const [paid] = await db
        .update(schema.progressInvoices)
        .set({ status: "paid", paidAt: new Date() })
        .where(and(eq(schema.progressInvoices.id, id), eq(schema.progressInvoices.status, "sent")))
        .returning({ id: schema.progressInvoices.id });
      if (!paid) throw new UserError("This invoice is already marked paid.");
      try {
        await db.insert(schema.payments).values({ projectId: invoice.projectId, progressInvoiceId: id, label: `${invoice.label} · ${invoice.number}`, amountCents: invoice.amountCents, receivedOn: todayString() });
        // Keyed to the bill, so undoing and marking it paid again doesn't thank them twice.
        thankForPayment(invoice.projectId, { id, label: invoice.label, amountCents: invoice.amountCents, receivedOn: todayString() });
      } catch (error) {
        await db.update(schema.progressInvoices).set({ status: "sent", paidAt: null }).where(eq(schema.progressInvoices.id, id));
        throw error;
      }
      refreshRecord(token);
    },
    "Marked paid",
  );
}

export async function undoInvoicePaid(id: string): Promise<ActionResult> {
  return attempt(
    "undoInvoicePaid",
    async () => {
      const { invoice, token } = await owned(id);
      if (invoice.status !== "paid") throw new UserError("This invoice isn't marked paid.");
      const db = getDb();
      await db.batch([
        db.delete(schema.payments).where(eq(schema.payments.progressInvoiceId, id)),
        db.update(schema.progressInvoices).set({ status: "sent", paidAt: null }).where(eq(schema.progressInvoices.id, id)),
      ]);
      refreshRecord(token);
    },
    "Back to unpaid",
  );
}

export async function cancelInvoice(id: string): Promise<ActionResult> {
  return attempt(
    "cancelInvoice",
    async () => {
      const { token } = await owned(id);
      const [gone] = await getDb()
        .delete(schema.progressInvoices)
        .where(and(eq(schema.progressInvoices.id, id), eq(schema.progressInvoices.status, "sent")))
        .returning({ id: schema.progressInvoices.id });
      if (!gone) throw new UserError("This invoice is paid. Undo the payment first.");
      refreshRecord(token);
    },
    "Invoice taken back",
  );
}
