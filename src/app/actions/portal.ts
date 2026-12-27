"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { addDays, fmtDayLong, fmtStampLong } from "@/lib/dates";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refuseAfterFinalBill } from "@/server/final-bill";
import { loadQuote, loadSharedRecord } from "@/server/queries/project";
import { getMembership } from "@/server/session";
import { notify } from "@/server/notify";
import { bumpOrg, refreshRecord } from "@/server/revalidate";
import { reopenSelection } from "@/server/selections";
import { tellClientAfter } from "@/server/tell-client";
import { agreedTotals, taxOn } from "@/server/totals";
import { changeDocument, fingerprint, quoteDocument, readSignature } from "@/server/signing";
import type { SignatureInput } from "@/lib/signature";
import { cents } from "@/lib/money";

/* The client link has no account: the unguessable token is the credential, checked on every call. */

const GONE = "This quote can't be approved from here. It may have changed; refresh to see the latest.";
const SETTLED = "The final bill is already out, so the total can't change from here. Ask your contractor.";

async function projectByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new UserError("This link isn't valid anymore. Ask your contractor for a new one.");
  const [project] = await getDb().select().from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
  if (!project) throw new UserError("This link isn't valid anymore. Ask your contractor for a new one.");
  bumpOrg(project.organizationId);
  return project;
}

/** Answers have to be the client's own, so someone signed in to this company can look but not decide. */
async function decidingProject(token: string) {
  const project = await projectByToken(token);
  if ((await getMembership().catch(() => null))?.org?.id === project.organizationId) throw new UserError("You're signed in as the contractor. Only your client can answer from this link.");
  return project;
}

/** `seen` is the fingerprint of what was on the client's screen. If anything in it changed since, they get to read it again before signing. */
export async function approveQuote(token: string, quoteId: string, seen: string, signature: SignatureInput): Promise<ActionResult> {
  return attempt(
    "approveQuote",
    async () => {
      const project = await decidingProject(token);
      const signed = readSignature(signature);
      const db = getDb();
      const [shown, [org]] = await Promise.all([loadQuote(project.id), db.select({ terms: schema.organizations.terms }).from(schema.organizations).where(eq(schema.organizations.id, project.organizationId)).limit(1)]);
      if (!shown || shown.id !== quoteId) throw new UserError(GONE);
      const document = quoteDocument(shown, org?.terms ?? null);
      const print = fingerprint(document);
      const total = shown.total;
      if (print !== seen) {
        refreshRecord(token);
        throw new UserError("The quote changed while you were reading. Look it over, then sign.");
      }
      const [quote] = await db
        .update(schema.quotes)
        .set({ status: "approved", approvedAt: new Date() })
        .where(and(eq(schema.quotes.id, quoteId), eq(schema.quotes.projectId, project.id), eq(schema.quotes.allowLinkApproval, true), inArray(schema.quotes.status, ["sent", "viewed"])))
        .returning({ id: schema.quotes.id, approvedAt: schema.quotes.approvedAt });
      if (!quote) throw new UserError(GONE);
      try {
        await db.insert(schema.signatures).values({ projectId: project.id, quoteId: quote.id, ...signed, document, fingerprint: print, signedAt: quote.approvedAt ?? new Date() });
      } catch (error) {
        // An approval without its signature would look like one the client never gave.
        await db.update(schema.quotes).set({ status: shown.status, approvedAt: null }).where(eq(schema.quotes.id, quote.id));
        throw error;
      }
      await db.update(schema.projects).set({ status: "active" }).where(and(eq(schema.projects.id, project.id), eq(schema.projects.status, "quoting")));
      await notify(project, "quote_approved", `Quote approved for ${project.name}`, "quote", undefined, { email: true });
      const first = shown?.milestones[0];
      tellClientAfter(project.id, "quote_approved", {
        amount: cents(total),
        details: { approvedAt: `${fmtStampLong(quote.approvedAt ?? new Date())}, signed by ${signed.signerName}`, deposit: first ? `${cents(first.amountCents)} on approval` : "" },
        key: `quote-approved:${quote.id}`,
      });
      refreshRecord(token);
    },
    "Signed and approved",
  );
}

export async function decideChange(token: string, changeId: string, decision: "approved" | "declined", seen?: string, signature?: SignatureInput): Promise<ActionResult> {
  return attempt(
    "decideChange",
    async () => {
      if (decision !== "approved" && decision !== "declined") throw new UserError("Pick approve or decline.");
      const project = await decidingProject(token);
      if (decision === "approved") await refuseAfterFinalBill(project.id, SETTLED);
      const db = getDb();
      const c = schema.changeOrders;
      const signed = decision === "approved" ? readSignature(signature) : null;
      let document: ReturnType<typeof changeDocument> | null = null;
      if (signed) {
        const [quote, all] = await Promise.all([loadQuote(project.id), db.select().from(c).where(eq(c.projectId, project.id))]);
        const asked = all.find((x) => x.id === changeId);
        if (!asked || asked.status !== "pending") throw new UserError("This change was already decided or withdrawn. Refresh to see the latest.");
        document = changeDocument(asked, agreedTotals(quote?.status === "approved" ? quote.subtotal : 0, all).agreed);
        if (fingerprint(document) !== seen) {
          refreshRecord(token);
          throw new UserError("Your total changed while you were reading. Look it over, then sign.");
        }
      }
      const [change] = await db
        .update(schema.changeOrders)
        .set({ status: decision, decidedAt: new Date() })
        .where(and(eq(schema.changeOrders.id, changeId), eq(schema.changeOrders.projectId, project.id), eq(schema.changeOrders.status, "pending")))
        .returning();
      if (!change) throw new UserError("This change was already decided or withdrawn. Refresh to see the latest.");
      if (signed && document) {
        try {
          await db.insert(schema.signatures).values({ projectId: project.id, changeOrderId: change.id, ...signed, document, fingerprint: fingerprint(document), signedAt: change.decidedAt ?? new Date() });
        } catch (error) {
          await db.update(c).set({ status: "pending", decidedAt: null }).where(eq(c.id, change.id));
          throw error;
        }
      }
      if (decision === "approved" && change.scheduleDays && project.finishesOn) {
        await db.update(schema.projects).set({ finishesOn: addDays(project.finishesOn, change.scheduleDays) }).where(eq(schema.projects.id, project.id));
      }
      if (decision === "declined") await reopenSelection(change.id);
      await notify(project, decision === "approved" ? "change_approved" : "change_declined", `CO-${change.number} ${decision}: ${change.title}`, "changes", undefined, { email: true, detail: change.title });
      if (decision === "approved")
        tellClientAfter(project.id, "change_approved", async () => {
          const record = await loadSharedRecord(project.id);
          if (!record?.quote) return null;
          const days = change.scheduleDays;
          return {
            title: change.title,
            amount: cents(change.amountCents, { sign: true }),
            note: days && record.project.finishesOn ? `${fmtDayLong(record.project.finishesOn)}, ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days > 0 ? "later" : "sooner"}` : "",
            details: { newTotal: cents(record.totals.agreed + taxOn(record.totals.agreed, record.quote.taxRateBps)), approvedAt: `${fmtStampLong(change.decidedAt ?? new Date())}, signed by ${signed!.signerName}` },
            key: `change-approved:${change.id}`,
          };
        });
      refreshRecord(token);
    },
    decision === "approved" ? "Signed. Your total is updated" : "Change declined",
  );
}

export async function answerDecision(token: string, decisionId: string, choice: string): Promise<ActionResult> {
  return attempt(
    "answerDecision",
    async () => {
      const project = await decidingProject(token);
      const db = getDb();
      const [decision] = await db.select().from(schema.decisions).where(and(eq(schema.decisions.id, decisionId), eq(schema.decisions.projectId, project.id))).limit(1);
      if (!decision) throw new UserError("This question was withdrawn. Refresh to see the latest.");
      if (!decision.options.includes(choice)) throw new UserError("Pick one of the options.");
      const [saved] = await db
        .update(schema.decisions)
        .set({ choice, decidedAt: new Date() })
        .where(and(eq(schema.decisions.id, decisionId), isNull(schema.decisions.decidedAt)))
        .returning({ id: schema.decisions.id });
      if (!saved) throw new UserError("You already answered this one.");
      await notify(project, "decision_answered", `${decision.title}: ${choice.split("|")[0]}`, "changes", undefined, { email: true, detail: decision.title, answer: choice.split("|")[0] });
      refreshRecord(token);
    },
    `Saved: ${choice}`,
  );
}

/** Saves a pick. When it costs more or less than the allowance, the difference goes out as a change the client still has to approve. */
export async function pickSelection(token: string, selectionId: string, optionId: string): Promise<ActionResult<{ difference: number }>> {
  return attempt("pickSelection", async () => {
    const project = await decidingProject(token);
    const db = getDb();
    const s = schema.selections;
    const o = schema.selectionOptions;
    const [row] = await db
      .select({ selection: s, option: o })
      .from(s)
      .innerJoin(o, and(eq(o.selectionId, s.id), eq(o.id, optionId)))
      .where(and(eq(s.id, selectionId), eq(s.projectId, project.id)))
      .limit(1);
    if (!row) throw new UserError("This selection was withdrawn. Refresh to see the latest.");
    const difference = row.option.priceCents - row.selection.allowanceCents;
    if (difference) await refuseAfterFinalBill(project.id, SETTLED);
    const [saved] = await db.update(s).set({ chosenOptionId: optionId, decidedAt: new Date() }).where(and(eq(s.id, selectionId), isNull(s.decidedAt))).returning({ id: s.id });
    if (!saved) throw new UserError("You already picked this one.");
    if (difference) {
      const co = schema.changeOrders;
      const insert = () =>
        db
          .insert(co)
          .values({
            projectId: project.id,
            title: `${row.selection.title}: ${row.option.name}`.slice(0, 180),
            description: `${row.option.name} is ${cents(row.option.priceCents)}. The quote allows ${cents(row.selection.allowanceCents)}.`,
            amountCents: difference,
            number: sql`(select coalesce(max(${co.number}), 0) + 1 from ${co} where ${co.projectId} = ${project.id})`,
          })
          .returning({ id: co.id });
      try {
        const [change] = await insert().catch(insert);
        await db.update(s).set({ changeOrderId: change.id }).where(eq(s.id, selectionId));
      } catch (error) {
        await db.update(s).set({ chosenOptionId: null, decidedAt: null }).where(eq(s.id, selectionId));
        throw error;
      }
    }
    await notify(project, "decision_answered", `${row.selection.title}: ${row.option.name}`, "changes", undefined, { email: true, detail: row.selection.title, answer: row.option.name });
    refreshRecord(token);
    return { difference };
  });
}

/** Lets the contractor see when the client first opened a sent quote. */
export async function markQuoteViewed(token: string): Promise<void> {
  try {
    const project = await projectByToken(token);
    const updated = await getDb()
      .update(schema.quotes)
      .set({ status: "viewed", viewedAt: new Date() })
      .where(and(eq(schema.quotes.projectId, project.id), eq(schema.quotes.status, "sent")))
      .returning({ id: schema.quotes.id });
    if (updated.length) {
      await notify(project, "quote_viewed", `Quote opened for ${project.name}`, "quote");
      refreshRecord(token);
    }
  } catch (error) {
    if (!(error instanceof UserError)) console.error("[action] markQuoteViewed failed", error);
  }
}
