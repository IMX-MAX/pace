"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isIconKey } from "@/content/icons";
import { lineTotal } from "@/lib/money";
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

async function quoteForAction(quoteId: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ quote: schema.quotes, project: schema.projects })
    .from(schema.quotes)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.quotes.projectId))
    .where(and(eq(schema.quotes.id, quoteId), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That quote doesn't exist or belongs to another company.");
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

/** Saves, locks in the payment schedule, and publishes the quote on the client link. */
export async function sendQuote(quoteId: string, draft: QuoteDraft): Promise<ActionResult<{ token: string }>> {
  const saved = await saveQuote(quoteId, draft);
  if (!saved.ok) return saved;
  return attempt(
    "sendQuote",
    async () => {
      const { quote, project } = await quoteForAction(quoteId);
      const subtotal = draft.sections.flatMap((s) => s.items).reduce((a, i) => a + lineTotal(i.quantity, i.unitPriceCents), 0);
      if (subtotal <= 0) throw new UserError("Add at least one priced line before sending.");
      if (!project.clientId) throw new UserError("Add a client to this job first.");
      const db = getDb();
      const milestones = splitPayments(subtotal + taxOn(subtotal, draft.taxRateBps));
      await db.batch([
        db.delete(schema.paymentMilestones).where(eq(schema.paymentMilestones.quoteId, quote.id)),
        db.insert(schema.paymentMilestones).values(milestones.map((m, position) => ({ quoteId: quote.id, position, label: m.label, amountCents: m.amountCents }))),
        db.update(schema.quotes).set({ status: "sent", sentAt: new Date(), viewedAt: null }).where(eq(schema.quotes.id, quote.id)),
      ]);
      refreshRecord(project.clientLinkToken);
      return { token: project.clientLinkToken };
    },
    "Quote is live on the client link",
  );
}
