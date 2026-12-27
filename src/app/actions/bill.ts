"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { todayString } from "@/lib/dates";
import { cents } from "@/lib/money";
import { sendClientPortalEmail } from "@/server/email";
import { thankForPayment } from "@/server/payment-email";
import { day, money, requiredText } from "@/server/form";
import { nextInvoiceNumber } from "@/server/invoice-number";
import { loadSharedRecord } from "@/server/queries/project";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";
import { taxOn } from "@/server/totals";

/** Draws the bill from the approved quote's sections plus every approved change, so each line has a source. */
export async function draftBill(projectId: string): Promise<ActionResult> {
  return attempt(
    "draftBill",
    async () => {
      const { project, org } = await projectForAction(projectId);
      const record = await loadSharedRecord(project.id);
      if (!record?.quote || record.quote.status !== "approved") throw new UserError("The final bill is drawn from an approved quote. Get the quote approved first.");
      if (record.invoice && record.invoice.status !== "draft") throw new UserError("This bill was already sent, so it can't be redrawn.");
      const db = getDb();
      let invoiceId = record.invoice?.id;
      if (!invoiceId) {
        const [created] = await db
          .insert(schema.invoices)
          .values({ projectId: project.id, number: await nextInvoiceNumber(org.id), taxRateBps: record.quote.taxRateBps })
          .onConflictDoNothing({ target: schema.invoices.projectId })
          .returning({ id: schema.invoices.id });
        if (!created) throw new UserError("Someone else just drew up this bill. Refresh to see it.");
        invoiceId = created.id;
      }
      const lines = [
        ...record.quote.sections.map((s) => ({ description: s.title, amountCents: s.totalCents, quoteSectionId: s.id })),
        ...record.totals.approved.map((c) => ({ description: c.title, amountCents: c.amountCents, changeOrderId: c.id })),
      ].map((l, position) => ({ ...l, position, invoiceId: invoiceId! }));
      await db.batch([
        db.delete(schema.invoiceLines).where(eq(schema.invoiceLines.invoiceId, invoiceId)),
        db.insert(schema.invoiceLines).values(lines),
        db.update(schema.invoices).set({ taxRateBps: record.quote.taxRateBps }).where(eq(schema.invoices.id, invoiceId)),
      ]);
      refreshRecord(project.clientLinkToken);
    },
    "Final bill drawn from the quote and approved changes",
  );
}

export async function sendBill(projectId: string): Promise<ActionResult> {
  const result = await attempt("sendBill", async () => {
    const { project, org, member } = await projectForAction(projectId);
    const record = await loadSharedRecord(project.id);
    const invoice = record?.invoice;
    if (!record || !invoice) throw new UserError("Draw up the bill first.");
    if (invoice.status !== "draft") throw new UserError("This bill was already sent.");
    const pending = record.totals.pending;
    if (pending.length) throw new UserError(`CO-${pending[0].number} is still awaiting approval. Withdraw it or wait for the client before sending the bill.`);
    const billed = invoice.lines.reduce((a, l) => a + l.amountCents, 0);
    if (billed !== record.totals.agreed) throw new UserError("The bill doesn't match the agreed total anymore. Redraw it first.");
    const db = getDb();
    // Unpaid progress invoices become part of the final balance, so the client is never asked for the same money twice.
    await db.batch([
      db.update(schema.invoices).set({ status: "sent", sentAt: new Date(), issuedOn: todayString() }).where(eq(schema.invoices.id, invoice.id)),
      db.update(schema.progressInvoices).set({ status: "rolled" }).where(and(eq(schema.progressInvoices.projectId, project.id), eq(schema.progressInvoices.status, "sent"))),
    ]);
    const totalWithTax = billed + taxOn(billed, invoice.taxRateBps);
    const amount = cents(totalWithTax);
    const emailed = record.client?.email
      ? await sendClientPortalEmail({
          kind: "bill_sent",
          to: record.client.email,
          clientName: record.client.name,
          org,
          replyTo: org.email ?? member.email,
          projectName: project.name,
          subject: `Your final bill for ${project.name}`,
          heading: "Here's your final bill.",
          body: `It's your quote plus the changes you approved${invoice.taxRateBps ? ", with tax" : ""}. Each line shows where it came from.`,
          number: invoice.number,
          ctaLabel: "See the final bill",
          token: project.clientLinkToken,
          amount,
        })
      : false;
    refreshRecord(project.clientLinkToken);
    return { emailed };
  });
  return result.ok ? { ok: true, data: undefined, message: result.data.emailed ? "Final bill emailed to client" : "Final bill is on the client link" } : result;
}

export async function recordPayment(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "recordPayment",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const amountCents = money(form, "amount", { label: "the amount" });
      if (amountCents === 0) throw new UserError("A payment needs an amount.");
      const db = getDb();
      const record = await loadSharedRecord(project.id);
      const [payment] = await db.insert(schema.payments).values({
        projectId: project.id,
        invoiceId: record?.invoice?.id ?? null,
        label: requiredText(form, "label", { label: "what the payment was for", max: 80 }),
        amountCents,
        receivedOn: day(form, "receivedOn", { label: "the date received" }) ?? todayString(),
      }).returning();
      const invoice = record?.invoice;
      if (invoice && invoice.status === "sent") {
        const paid = record.payments.reduce((a, p) => a + p.amountCents, 0) + amountCents;
        const subtotal = invoice.lines.reduce((a, l) => a + l.amountCents, 0);
        if (paid >= subtotal + taxOn(subtotal, invoice.taxRateBps)) await db.update(schema.invoices).set({ status: "paid" }).where(eq(schema.invoices.id, invoice.id));
      }
      thankForPayment(project.id, payment);
      refreshRecord(project.clientLinkToken);
    },
    "Payment recorded",
  );
}
