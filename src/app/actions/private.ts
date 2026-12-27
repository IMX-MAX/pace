"use server";

import { todayString } from "@/lib/dates";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { day, money, oneOf, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

/* Costs, receipts and notes are contractor-only: none of this is read by the client link. */

export async function addCost(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "addCost",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      await getDb().insert(schema.jobCosts).values({
        projectId: project.id,
        kind: oneOf(form, "kind", schema.costKind.enumValues, "a cost type"),
        vendor: text(form, "vendor", { label: "the vendor", max: 80 }),
        amountCents: money(form, "amount", { label: "the amount" }),
        incurredOn: day(form, "incurredOn", { label: "the date" }) ?? todayString(),
        note: text(form, "note", { label: "the note", max: 200 }),
      });
      refreshRecord();
    },
    "Cost added. Only your team can see it",
  );
}

export async function addNote(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "addNote",
    async () => {
      const { project, member } = await projectForAction(String(form.get("projectId") ?? ""));
      const body = requiredText(form, "body", { label: "a note", max: 1000 });
      await getDb().insert(schema.internalNotes).values({ projectId: project.id, authorId: member.id, body });
      refreshRecord();
    },
    "Note saved. Only your team can see it",
  );
}

async function owned(kind: "cost" | "note", id: string) {
  const { org } = await memberForAction();
  const db = getDb();
  const rows =
    kind === "cost"
      ? await db.select({ id: schema.jobCosts.id }).from(schema.jobCosts).innerJoin(schema.projects, eq(schema.projects.id, schema.jobCosts.projectId)).where(and(eq(schema.jobCosts.id, id), eq(schema.projects.organizationId, org.id))).limit(1)
      : await db.select({ id: schema.internalNotes.id }).from(schema.internalNotes).innerJoin(schema.projects, eq(schema.projects.id, schema.internalNotes.projectId)).where(and(eq(schema.internalNotes.id, id), eq(schema.projects.organizationId, org.id))).limit(1);
  if (!rows.length) throw new UserError("That entry doesn't exist anymore.");
}

export async function deleteCost(costId: string): Promise<ActionResult> {
  return attempt("deleteCost", async () => {
    await owned("cost", costId);
    const db = getDb();
    const [cost] = await db.select({ receiptId: schema.jobCosts.receiptId, timeEntryId: schema.jobCosts.timeEntryId }).from(schema.jobCosts).where(eq(schema.jobCosts.id, costId)).limit(1);
    if (cost?.timeEntryId) throw new UserError("This cost comes from clocked hours. Change them under Hours.");
    if (cost?.receiptId) await db.delete(schema.receipts).where(eq(schema.receipts.id, cost.receiptId));
    else await db.delete(schema.jobCosts).where(eq(schema.jobCosts.id, costId));
    refreshRecord();
  });
}

export async function deleteNote(noteId: string): Promise<ActionResult> {
  return attempt("deleteNote", async () => {
    await owned("note", noteId);
    await getDb().delete(schema.internalNotes).where(eq(schema.internalNotes.id, noteId));
    refreshRecord();
  });
}
