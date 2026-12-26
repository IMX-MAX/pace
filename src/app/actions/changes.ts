"use server";

import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { int, money, pickIcon, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { reopenSelection } from "@/server/selections";
import { memberForAction, projectForAction } from "@/server/session";

/** CO numbers count up per job. The unique index catches a race and we retry once. */
export async function sendChange(_prev: ActionResult | null, form: FormData): Promise<ActionResult<{ number: number }>> {
  return attempt("sendChange", async () => {
    const { project } = await projectForAction(String(form.get("projectId") ?? ""));
    const db = getDb();
    const [approved] = await db
      .select({ id: schema.quotes.id })
      .from(schema.quotes)
      .where(and(eq(schema.quotes.projectId, project.id), eq(schema.quotes.status, "approved")))
      .limit(1);
    if (!approved) throw new UserError("Changes start once the client approves the quote. Until then, edit the quote itself.");
    const values = {
      projectId: project.id,
      title: requiredText(form, "title", { label: "what's changing", max: 120 }),
      icon: pickIcon(form),
      description: text(form, "description", { label: "the details", max: 600 }),
      amountCents: money(form, "amount", { label: "the price difference", allowNegative: true }),
      scheduleDays: int(form, "days", { label: "the schedule effect", min: -60, max: 120 }),
    };
    const insert = () =>
      db
        .insert(schema.changeOrders)
        .values({ ...values, number: sql`(select coalesce(max(${schema.changeOrders.number}), 0) + 1 from ${schema.changeOrders} where ${schema.changeOrders.projectId} = ${project.id})` })
        .returning({ number: schema.changeOrders.number });
    let rows;
    try {
      rows = await insert();
    } catch {
      rows = await insert();
    }
    refreshRecord(project.clientLinkToken);
    return { number: rows[0].number };
  });
}

export async function withdrawChange(changeId: string): Promise<ActionResult> {
  return attempt("withdrawChange", async () => {
    const { org } = await memberForAction();
    const db = getDb();
    const [row] = await db
      .select({ change: schema.changeOrders, project: schema.projects })
      .from(schema.changeOrders)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.changeOrders.projectId))
      .where(and(eq(schema.changeOrders.id, changeId), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    if (!row) throw new UserError("That change doesn't exist anymore.");
    if (row.change.status !== "pending") throw new UserError(`CO-${row.change.number} was already ${row.change.status}.`);
    await db.update(schema.changeOrders).set({ status: "withdrawn", decidedAt: new Date() }).where(and(eq(schema.changeOrders.id, changeId), eq(schema.changeOrders.status, "pending")));
    await reopenSelection(changeId);
    refreshRecord(row.project.clientLinkToken);
  });
}
