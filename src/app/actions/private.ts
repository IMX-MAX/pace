"use server";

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
        incurredOn: day(form, "incurredOn", { label: "the date" }),
        note: text(form, "note", { label: "the note", max: 200 }),
      });
      refreshRecord();
    },
    "Cost added. Only you can see it",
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
    "Note saved. Only you can see it",
  );
}

async function owned<T extends typeof schema.jobCosts | typeof schema.internalNotes>(table: T, id: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ id: table.id })
    .from(table)
    .innerJoin(schema.projects, eq(schema.projects.id, table.projectId))
    .where(and(eq(table.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That entry doesn't exist anymore.");
}

export async function deleteCost(costId: string): Promise<ActionResult> {
  return attempt("deleteCost", async () => {
    await owned(schema.jobCosts, costId);
    await getDb().delete(schema.jobCosts).where(eq(schema.jobCosts.id, costId));
    refreshRecord();
  });
}

export async function deleteNote(noteId: string): Promise<ActionResult> {
  return attempt("deleteNote", async () => {
    await owned(schema.internalNotes, noteId);
    await getDb().delete(schema.internalNotes).where(eq(schema.internalNotes.id, noteId));
    refreshRecord();
  });
}
