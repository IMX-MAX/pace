"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { redirect } from "next/navigation";
import { PROJECT_STATUSES, type ProjectStatus } from "@/content/project-status";
import { isJobColor } from "@/content/job-colors";
import { templateById } from "@/content/quote-templates";
import { getDb, schema } from "@/db";
import { day, pickIcon, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A new job starts as a draft quote, seeded from the chosen starter scope, ready for the quote builder. */
export async function createProject(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  let projectId = "";
  const result = await attempt("createProject", async () => {
    const { org } = await memberForAction();
    const existingClientId = text(form, "clientId", { label: "the client", max: 36 });
    const name = requiredText(form, "name", { label: "a job name", max: 80 });
    const startsOn = day(form, "startsOn", { label: "a start date" });
    const finishesOn = day(form, "finishesOn", { label: "a finish date" });
    if (startsOn && finishesOn && finishesOn < startsOn) throw new UserError("The finish date is before the start date.");

    const db = getDb();
    let clientId: string;
    let newClient: typeof schema.clients.$inferInsert | null = null;
    if (existingClientId) {
      const [found] = await db
        .select({ id: schema.clients.id })
        .from(schema.clients)
        .where(and(eq(schema.clients.id, existingClientId), eq(schema.clients.organizationId, org.id)))
        .limit(1);
      if (!found) throw new UserError("That client doesn't exist anymore. Add them as a new client.");
      clientId = found.id;
    } else {
      const clientEmail = text(form, "clientEmail", { label: "the client's email", max: 254 })?.toLowerCase() ?? null;
      if (clientEmail && !EMAIL.test(clientEmail)) throw new UserError("The client's email doesn't look right.");
      clientId = randomUUID();
      newClient = {
        id: clientId,
        organizationId: org.id,
        name: requiredText(form, "clientName", { label: "the client's name", max: 80 }),
        email: clientEmail,
        phone: text(form, "clientPhone", { label: "the client's phone", max: 40 }),
      };
    }
    // One past the highest number in use, so deleting a job never hands out a number twice.
    const [{ last }] = await db
      .select({ last: sql<number>`coalesce(max(nullif(regexp_replace(${schema.quotes.number}, '\\D', '', 'g'), '')::int), 1000)` })
      .from(schema.quotes)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.quotes.projectId))
      .where(eq(schema.projects.organizationId, org.id));
    const quoteId = randomUUID();
    const template = templateById(text(form, "template", { label: "the starting scope", max: 20 }));
    const sections = template.sections.map((sec, position) => ({ id: randomUUID(), quoteId, position, title: sec.title }));
    const items = template.sections.flatMap((sec, si) =>
      sec.items.map((i, position) => ({ sectionId: sections[si].id, position, description: i.description, quantity: String(i.quantity), unit: i.unit, unitPriceCents: 0 })),
    );
    projectId = randomUUID();
    const writes: BatchItem<"pg">[] = [
      ...(newClient ? [db.insert(schema.clients).values(newClient)] : []),
      db.insert(schema.projects).values({
        id: projectId,
        organizationId: org.id,
        clientId,
        name,
        icon: pickIcon(form),
        color: isJobColor(form.get("color")) ? (form.get("color") as string) : null,
        address: text(form, "address", { label: "the address", max: 160 }),
        startsOn,
        finishesOn,
        clientLinkToken: randomBytes(24).toString("base64url"),
      }),
      db.insert(schema.quotes).values({ id: quoteId, projectId, number: `Q-${Number(last) + 1}`, taxRateBps: org.taxEnabled ? org.taxRateBps : 0 }),
      db.insert(schema.quoteSections).values(sections),
      ...(items.length ? [db.insert(schema.quoteLineItems).values(items)] : []),
    ];
    await db.batch(writes as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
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

/** Loads the given jobs, refusing the whole batch if any one belongs to another company. */
async function ownedProjects(ids: string[]) {
  const { org } = await memberForAction();
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) throw new UserError("Pick at least one job.");
  const rows = await getDb()
    .select({ id: schema.projects.id, token: schema.projects.clientLinkToken, status: schema.projects.status })
    .from(schema.projects)
    .where(and(inArray(schema.projects.id, unique), eq(schema.projects.organizationId, org.id)));
  if (rows.length !== unique.length) throw new UserError("One of those jobs doesn't exist anymore. Refresh and try again.");
  return rows;
}

const STATUS_DONE: Record<ProjectStatus, string> = { quoting: "Marked not started", active: "Marked in progress", complete: "Marked complete", archived: "Archived" };

/** Moves jobs through Not started → In progress → Complete → Archived (and back). */
export async function setProjectStatus(ids: string | string[], status: ProjectStatus): Promise<ActionResult> {
  const list = Array.isArray(ids) ? ids : [ids];
  return attempt(
    "setProjectStatus",
    async () => {
      if (!PROJECT_STATUSES.includes(status)) throw new UserError("That status doesn't exist.");
      const rows = await ownedProjects(list);
      await getDb().update(schema.projects).set({ status, updatedAt: new Date() }).where(inArray(schema.projects.id, rows.map((r) => r.id)));
      rows.forEach((r) => refreshRecord(r.token));
    },
    list.length > 1 ? `${STATUS_DONE[status]}: ${list.length} jobs` : STATUS_DONE[status],
  );
}

/** Deletes jobs and everything recorded on them. Clients stay on file. */
export async function deleteProjects(ids: string | string[]): Promise<ActionResult> {
  const list = Array.isArray(ids) ? ids : [ids];
  return attempt(
    "deleteProjects",
    async () => {
      const rows = await ownedProjects(list);
      await getDb().delete(schema.projects).where(inArray(schema.projects.id, rows.map((r) => r.id)));
      rows.forEach((r) => refreshRecord(r.token));
    },
    list.length > 1 ? `Deleted ${list.length} jobs` : "Job deleted",
  );
}
