"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { day, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A new job starts as a draft quote with one empty section, ready for the quote builder. */
export async function createProject(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  let projectId = "";
  const result = await attempt("createProject", async () => {
    const { org } = await memberForAction();
    const clientName = requiredText(form, "clientName", { label: "the client's name", max: 80 });
    const clientEmail = text(form, "clientEmail", { label: "the client's email", max: 254 })?.toLowerCase() ?? null;
    if (clientEmail && !EMAIL.test(clientEmail)) throw new UserError("The client's email doesn't look right.");
    const name = requiredText(form, "name", { label: "a job name", max: 80 });
    const startsOn = day(form, "startsOn", { label: "a start date" });
    const finishesOn = day(form, "finishesOn", { label: "a finish date" });
    if (startsOn && finishesOn && finishesOn < startsOn) throw new UserError("The finish date is before the start date.");

    const db = getDb();
    const [{ quotes: existing }] = await db
      .select({ quotes: count() })
      .from(schema.quotes)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.quotes.projectId))
      .where(eq(schema.projects.organizationId, org.id));
    const clientId = randomUUID();
    const quoteId = randomUUID();
    projectId = randomUUID();
    await db.batch([
      db.insert(schema.clients).values({ id: clientId, organizationId: org.id, name: clientName, email: clientEmail, phone: text(form, "clientPhone", { label: "the client's phone", max: 40 }) }),
      db.insert(schema.projects).values({
        id: projectId,
        organizationId: org.id,
        clientId,
        name,
        address: text(form, "address", { label: "the address", max: 160 }),
        startsOn,
        finishesOn,
        clientLinkToken: randomBytes(24).toString("base64url"),
      }),
      db.insert(schema.quotes).values({ id: quoteId, projectId, number: `Q-${1001 + existing}` }),
      db.insert(schema.quoteSections).values({ quoteId, position: 0, title: "Scope of work" }),
    ]);
    refreshRecord();
  });
  if (result.ok) redirect(`/app/projects/${projectId}/quote`);
  return result;
}

export async function updateClientHeadline(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "updateClientHeadline",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const headline = text(form, "headline", { label: "the update", max: 140 });
      await getDb().update(schema.projects).set({ clientHeadline: headline }).where(eq(schema.projects.id, project.id));
      refreshRecord(project.clientLinkToken);
    },
    "Update posted to the client link",
  );
}

export async function setProjectStatus(projectId: string, status: "active" | "complete" | "archived"): Promise<ActionResult> {
  return attempt("setProjectStatus", async () => {
    const { project } = await projectForAction(projectId);
    await getDb().update(schema.projects).set({ status }).where(eq(schema.projects.id, project.id));
    refreshRecord(project.clientLinkToken);
  });
}
