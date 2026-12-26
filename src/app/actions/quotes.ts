"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isIconKey } from "@/content/icons";
import { lineTotal } from "@/lib/money";
import { notify } from "@/server/notify";
import { loadQuote } from "@/server/queries/project";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction } from "@/server/session";
import { splitPayments, taxOn } from "@/server/totals";

export type QuoteDraft = {
  taxRateBps: number;
  showUnitPrices: boolean;
  allowLinkApproval: boolean;
  sections: { title: string; icon?: string; items: { description: string; quantity: number; unit: string; unitPriceCents: number }[] }[];
};

async function ownedQuote(quoteId: string) {
  const { org, member } = await memberForAction();
  const [row] = await getDb()
    .select({ quote: schema.quotes, project: schema.projects })
    .from(schema.quotes)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.quotes.projectId))
    .where(and(eq(schema.quotes.id, quoteId), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That quote doesn't exist or belongs to another company.");
  return { ...row, member };
}

async function quoteForAction(quoteId: string) {
  const row = await ownedQuote(quoteId);
  if (row.quote.status === "approved") throw new UserError("This quote is approved. Send a change order for anything new.");
  return row;
}

function validate(draft: QuoteDraft) {
  if (!Array.isArray(draft.sections) || draft.sections.length === 0) throw new UserError("Add at least one section.");
  if (draft.sections.length > 40) throw new UserError("Quotes can have up to 40 sections.");
  if (!Number.isInteger(draft.taxRateBps) || draft.taxRateBps < 0 || draft.taxRateBps > 3000) throw new UserError("Tax needs to be between 0% and 30%.");
  let lines = 0;
  draft.sections.forEach((s, si) => {
    if (!s.title?.trim()) throw new UserError(`Section ${si + 1} needs a name.`);
    if (s.title.length > 80) throw new UserError(`"${s.title.slice(0, 20)}…" is too long for a section name.`);
    s.items.forEach((i) => {
      lines++;
      if (!i.description?.trim()) throw new UserError(`Every line in "${s.title}" needs a description.`);
      if (i.description.length > 200) throw new UserError("Line descriptions are 200 characters max.");
      if (!Number.isFinite(i.quantity) || i.quantity < 0 || i.quantity > 1_000_000) throw new UserError(`Check the quantity on "${i.description}".`);
      if (!Number.isInteger(i.unitPriceCents) || i.unitPriceCents < 0 || i.unitPriceCents > 1_000_000_00) throw new UserError(`Check the unit price on "${i.description}".`);
      if (i.unit && i.unit.length > 16) throw new UserError(`Units are 16 characters max ("${i.unit}").`);
    });
  });
  if (lines > 300) throw new UserError("Quotes can have up to 300 lines.");
}

/** Saves the whole quote at once, so the stored version always matches what was on screen. */
export async function saveQuote(quoteId: string, draft: QuoteDraft): Promise<ActionResult<{ savedAt: string }>> {
  return attempt("saveQuote", async () => {
    const { quote, project } = await quoteForAction(quoteId);
    validate(draft);
    const db = getDb();
    const sections = draft.sections.map((s, position) => ({ id: randomUUID(), quoteId, position, title: s.title.trim(), icon: isIconKey(s.icon) ? s.icon : null }));
    const items = draft.sections.flatMap((s, si) =>
      s.items.map((i, position) => ({
        sectionId: sections[si].id,
        position,
        description: i.description.trim(),
        quantity: String(Math.round(i.quantity * 100) / 100),
        unit: i.unit?.trim() || null,
        unitPriceCents: i.unitPriceCents,
      })),
    );
    await db.batch([
      db.delete(schema.quoteSections).where(eq(schema.quoteSections.quoteId, quoteId)),
      db.insert(schema.quoteSections).values(sections),
      ...(items.length ? [db.insert(schema.quoteLineItems).values(items)] : []),
      db
        .update(schema.quotes)
        .set({ taxRateBps: draft.taxRateBps, showUnitPrices: draft.showUnitPrices, allowLinkApproval: draft.allowLinkApproval, updatedAt: new Date() })
        .where(eq(schema.quotes.id, quote.id)),
    ]);
    refreshRecord(project.clientLinkToken);
    return { savedAt: new Date().toISOString() };
  });
}

type Line = { quantity: number | string; unitPriceCents: number };
/** What sending writes: the payment schedule for the price, and the date it went out. */
function sending(quoteId: string, lines: Line[], taxRateBps: number) {
  const db = getDb();
  const subtotal = lines.reduce((a, i) => a + lineTotal(i.quantity, i.unitPriceCents), 0);
  if (subtotal <= 0) throw new UserError("Add at least one priced line before sending.");
  return [
    db.delete(schema.paymentMilestones).where(eq(schema.paymentMilestones.quoteId, quoteId)),
    db.insert(schema.paymentMilestones).values(splitPayments(subtotal + taxOn(subtotal, taxRateBps)).map((m, position) => ({ quoteId, position, label: m.label, amountCents: m.amountCents }))),
  ] as const;
}

/** Saves, locks in the payment schedule, and publishes the quote on the client link. */
export async function sendQuote(quoteId: string, draft: QuoteDraft): Promise<ActionResult<{ token: string }>> {
  const saved = await saveQuote(quoteId, draft);
  if (!saved.ok) return saved;
  return attempt(
    "sendQuote",
    async () => {
      const { quote, project } = await quoteForAction(quoteId);
      if (!project.clientId) throw new UserError("Add a client to this job first.");
      const db = getDb();
      await db.batch([
        ...sending(quote.id, draft.sections.flatMap((s) => s.items), draft.taxRateBps),
        db.update(schema.quotes).set({ status: "sent", sentAt: new Date(), viewedAt: null }).where(eq(schema.quotes.id, quote.id)),
      ]);
      refreshRecord(project.clientLinkToken);
      return { token: project.clientLinkToken };
    },
    "Quote is live on the client link",
  );
}

export type SetQuoteStatus = "draft" | "sent" | "approved" | "declined";
const NOW: Record<SetQuoteStatus, string> = { draft: "Back to a draft", sent: "Quote is live on the client link", approved: "Marked approved", declined: "Marked declined" };

/** Changes a quote's status from the table, for answers that came in person or by phone. */
export async function setQuoteStatus(quoteId: string, status: SetQuoteStatus): Promise<ActionResult> {
  return attempt(
    "setQuoteStatus",
    async () => {
      if (!(status in NOW)) throw new UserError("That isn't a quote status.");
      const { quote, project, member } = await ownedQuote(quoteId);
      const full = (await loadQuote(project.id))!;
      if (full.id !== quote.id) throw new UserError("There is a newer quote on this job.");
      const db = getDb();
      const s = schema;
      if (quote.status === "approved" && status !== "approved") {
        // Once anything is built on the price, taking the approval back would leave the totals wrong.
        const [changes, bills, progress] = await Promise.all([
          db.select({ id: s.changeOrders.id }).from(s.changeOrders).where(eq(s.changeOrders.projectId, project.id)).limit(1),
          db.select({ id: s.invoices.id }).from(s.invoices).where(eq(s.invoices.projectId, project.id)).limit(1),
          db.select({ id: s.progressInvoices.id }).from(s.progressInvoices).where(eq(s.progressInvoices.projectId, project.id)).limit(1),
        ]);
        if (changes.length || bills.length || progress.length) throw new UserError("This job already has changes or invoices on the approved price, so the quote stays approved.");
      }
      const goingOut = (status === "sent" || status === "approved") && (quote.status === "draft" || !full.milestones.length);
      if (goingOut && !project.clientId) throw new UserError("Add a client to this job first.");
      const sentAt = status === "draft" ? null : (quote.sentAt ?? new Date());
      const set = db
        .update(s.quotes)
        .set({ status, sentAt: status === "sent" && goingOut ? new Date() : sentAt, viewedAt: status === "draft" || status === "sent" ? null : quote.viewedAt, approvedAt: status === "approved" ? new Date() : null })
        .where(and(eq(s.quotes.id, quote.id), eq(s.quotes.status, quote.status)));
      const jobStatus = status === "approved" && project.status === "quoting" ? "active" : quote.status === "approved" && status !== "approved" && project.status === "active" ? "quoting" : project.status;
      await db.batch([
        set,
        db.update(s.projects).set({ status: jobStatus }).where(eq(s.projects.id, project.id)),
        ...(goingOut ? sending(quote.id, full.sections.flatMap((x) => x.items), quote.taxRateBps) : []),
      ]);
      if (status === "approved") await notify(project, "quote_approved", `${member.name} marked ${quote.number} approved for ${project.name}`, "quote");
      refreshRecord(project.clientLinkToken);
    },
    NOW[status],
  );
}
