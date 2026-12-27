"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { MAX_CENTS, parseCents } from "@/lib/money";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

/* Budgets are contractor-only, like costs. */

async function sectionsOf(projectId: string) {
  const rows = await getDb()
    .select({ id: schema.quoteSections.id, status: schema.quotes.status })
    .from(schema.quoteSections)
    .innerJoin(schema.quotes, eq(schema.quotes.id, schema.quoteSections.quoteId))
    .where(eq(schema.quotes.projectId, projectId));
  return rows;
}

/** Saves every section's budget at once. An empty field clears it. */
export async function saveBudgets(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "saveBudgets",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const sections = await sectionsOf(project.id);
      if (!sections.some((s) => s.status === "approved")) throw new UserError("Set budgets once the quote is approved. Until then its sections can still change.");
      const values = sections.flatMap((s) => {
        const raw = String(form.get(`budget-${s.id}`) ?? "").trim();
        if (!raw) return [];
        const amountCents = parseCents(raw);
        if (amountCents === null || amountCents < 0 || amountCents > MAX_CENTS) throw new UserError("Each budget needs to be a dollar amount.");
        return [{ projectId: project.id, sectionId: s.id, amountCents }];
      });
      const db = getDb();
      await db.batch([db.delete(schema.sectionBudgets).where(eq(schema.sectionBudgets.projectId, project.id)), ...(values.length ? [db.insert(schema.sectionBudgets).values(values)] : [])]);
      refreshRecord();
    },
    "Budget saved. Only your team can see it",
  );
}

/** Says which quote section a cost belongs to. */
export async function setCostSection(costId: string, sectionId: string | null): Promise<ActionResult> {
  return attempt("setCostSection", async () => {
    const { org } = await memberForAction();
    const db = getDb();
    const [cost] = await db
      .select({ projectId: schema.jobCosts.projectId, timeEntryId: schema.jobCosts.timeEntryId })
      .from(schema.jobCosts)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.jobCosts.projectId))
      .where(and(eq(schema.jobCosts.id, costId), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    if (!cost) throw new UserError("That cost doesn't exist anymore.");
    if (sectionId && !(await sectionsOf(cost.projectId)).some((s) => s.id === sectionId)) throw new UserError("That section isn't on this job's quote.");
    await db.update(schema.jobCosts).set({ sectionId }).where(eq(schema.jobCosts.id, costId));
    if (cost.timeEntryId) await db.update(schema.timeEntries).set({ sectionId }).where(eq(schema.timeEntries.id, cost.timeEntryId));
    refreshRecord();
  });
}
