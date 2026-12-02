"use server";

import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isIconKey } from "@/content/icons";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";

export type IconTarget = "project" | "phase" | "section" | "change" | "decision";

async function projectIdOf(kind: IconTarget, id: string): Promise<string | undefined> {
  const db = getDb();
  if (kind === "project") return id;
  if (kind === "phase") return (await db.select({ p: schema.phases.projectId }).from(schema.phases).where(eq(schema.phases.id, id)).limit(1))[0]?.p;
  if (kind === "change") return (await db.select({ p: schema.changeOrders.projectId }).from(schema.changeOrders).where(eq(schema.changeOrders.id, id)).limit(1))[0]?.p;
  if (kind === "decision") return (await db.select({ p: schema.decisions.projectId }).from(schema.decisions).where(eq(schema.decisions.id, id)).limit(1))[0]?.p;
  return (
    await db.select({ p: schema.quotes.projectId }).from(schema.quoteSections).innerJoin(schema.quotes, eq(schema.quotes.id, schema.quoteSections.quoteId)).where(eq(schema.quoteSections.id, id)).limit(1)
  )[0]?.p;
}

/** Sets the picked icon on any job-owned record after checking the job is this company's. */
export async function setRecordIcon(kind: IconTarget, id: string, icon: string): Promise<ActionResult> {
  return attempt("setRecordIcon", async () => {
    if (!isIconKey(icon)) throw new UserError("Pick one of the icons.");
    const projectId = await projectIdOf(kind, id);
    if (!projectId) throw new UserError("That item was removed. Refresh to see the latest.");
    const { project } = await projectForAction(projectId);
    const db = getDb();
    if (kind === "project") await db.update(schema.projects).set({ icon }).where(eq(schema.projects.id, id));
    else if (kind === "phase") await db.update(schema.phases).set({ icon }).where(eq(schema.phases.id, id));
    else if (kind === "change") await db.update(schema.changeOrders).set({ icon }).where(eq(schema.changeOrders.id, id));
    else if (kind === "decision") await db.update(schema.decisions).set({ icon }).where(eq(schema.decisions.id, id));
    else await db.update(schema.quoteSections).set({ icon }).where(eq(schema.quoteSections.id, id));
    refreshRecord(project.clientLinkToken);
  });
}
