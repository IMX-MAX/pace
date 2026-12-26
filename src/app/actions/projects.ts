"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { redirect } from "next/navigation";
import { PROJECT_STATUSES, type ProjectStatus } from "@/content/project-status";
import { isJobColor } from "@/content/job-colors";
import { templateById } from "@/content/quote-templates";
import { getDb, schema } from "@/db";
import { quoteLines } from "@/server/ai/propose";
import { day, pickIcon, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { after } from "next/server";
import { composeArt } from "@/server/ai/art";
import { aiReady } from "@/server/ai/mistral";
import { checkAllowance } from "@/server/ai/usage";
import { sendClientPortalEmail, syncContractor } from "@/server/email";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

/** A new job's banner. If this fails, its page asks again when it's first opened. */
async function drawNewJob(orgId: string, job: { id: string; name: string; address: string | null }) {
  try {
    await checkAllowance(orgId);
    const art = await composeArt(job);
    if (!art) return;
    await getDb().update(schema.projects).set({ art }).where(eq(schema.projects.id, job.id));
  } catch (e) {
    console.error("[art]", e);
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function writtenLines(form: FormData) {
  const raw = form.get("lines");
  if (typeof raw !== "string") return null;
  let items: ReturnType<typeof quoteLines> = [];
  try {
    items = quoteLines(JSON.parse(raw));
  } catch {}
  return items.length ? [{ title: text(form, "section", { label: "the section", max: 80 }) ?? "Scope", items }] : null;
}

/** A new job starts as a draft quote, seeded from the chosen starter scope, ready for the quote builder. */
export async function createProject(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await startJob(form);
  if (result.ok) redirect(`/app/projects/${result.data.id}/quote`);
  return result;
}

/** The same, for callers that move to the quote themselves. */
export async function startJob(form: FormData): Promise<ActionResult<{ id: string }>> {
  return attempt("startJob", async () => {
    const { org, member } = await memberForAction();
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
    // The assistant hands over lines it wrote up; the job form picks a starter scope.
    const written = writtenLines(form);
    const template = written ? null : templateById(text(form, "template", { label: "the starting scope", max: 20 }));
    const scope = written ?? template!.sections.map((sec) => ({ title: sec.title, items: sec.items.map((i) => ({ ...i, unitPriceCents: 0 })) }));
    const sections = scope.map((sec, position) => ({ id: randomUUID(), quoteId, position, title: sec.title }));
    const items = scope.flatMap((sec, si) =>
      sec.items.map((i, position) => ({ sectionId: sections[si].id, position, description: i.description, quantity: String(i.quantity), unit: i.unit || null, unitPriceCents: i.unitPriceCents })),
    );
    const projectId = randomUUID();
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
    // Drawn after the answer goes back, so making a job is never slower for it.
    const made = { id: projectId, name, address: text(form, "address", { label: "the address", max: 160 }) };
    if (aiReady()) after(() => drawNewJob(org.id, made));
    after(() =>
      syncContractor({
        userId: member.userId,
        email: member.email,
        name: member.name,
        orgId: org.id,
        company: org.name,
        role: member.role,
        eventName: "job_created",
        eventProperties: { jobName: name },
        contactProperties: { hasCreatedJob: true },
      }),
    );
    refreshRecord();
    return { id: projectId };
  });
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

/** Emails the project's client link (or a quote/change reminder) via Loops without adding the client to marketing lists. */
export async function emailClientLink(projectId: string, reason: "link" | "quote" | "change" = "link"): Promise<ActionResult<{ emailed: boolean; token: string }>> {
  let clientFirst = "the client";
  let hasEmail = false;
  const result = await attempt("emailClientLink", async () => {
    const { project, org, member } = await projectForAction(projectId);
    const [client] = project.clientId
      ? await getDb().select({ name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1)
      : [];
    clientFirst = client?.name.trim().split(/\s+/)[0] || "the client";
    hasEmail = Boolean(client?.email?.trim());
    const copy =
      reason === "quote"
        ? {
            subject: `Reminder: quote for ${project.name} from ${org.name}`,
            heading: `Your quote for ${project.name} is waiting`,
            body: `${org.name} sent a quick reminder to review and approve the quote on your project link.`,
            ctaLabel: "Review quote",
          }
        : reason === "change"
          ? {
              subject: `Reminder: change order for ${project.name} from ${org.name}`,
              heading: `A change order for ${project.name} is waiting`,
              body: `${org.name} sent a quick reminder to review the pending change order on your project link.`,
              ctaLabel: "Review change",
            }
          : {
              subject: `Your project link for ${project.name} (${org.name})`,
              heading: `Open your ${project.name} project link`,
              body: `${org.name} shared your private project link for ${project.name}. No account needed. See the quote, schedule, photos, and updates in one place.`,
              ctaLabel: "Open project link",
            };
    const emailed = client?.email
      ? await sendClientPortalEmail({
          kind: "portal_reminder",
          to: client.email,
          clientName: client.name,
          orgName: org.name,
          replyTo: org.email ?? member.email,
          projectName: project.name,
          ...copy,
          token: project.clientLinkToken,
        })
      : false;
    return { emailed, token: project.clientLinkToken };
  });
  if (!result.ok) return result;
  const message = result.data.emailed
    ? `${reason === "link" ? "Client link" : "Reminder"} emailed to ${clientFirst}`
    : !hasEmail
      ? `No email on file for ${clientFirst}. Link copied instead.`
      : `Link copied. Send it to ${clientFirst}${reason === "link" ? "" : " as a reminder"}`;
  return { ...result, message };
}
