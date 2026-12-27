import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { after } from "next/server";
import { type PrefKey, readPrefs } from "@/content/preferences";
import { getDb, schema } from "@/db";
import { portalEmailReady, type PortalEmailKind, sendClientPortalEmail } from "./email";

type News = { title?: string; number?: string; note?: string; amount?: string; dueOn?: string; details?: Record<string, string>; key?: string };

/** Which switch in Settings turns each one off. Copies of an approval always go out: they're the client's proof. */
const SWITCH: Partial<Record<PortalEmailKind, PrefKey>> = {
  message: "clientNotes",
  payment_received: "clientNotes",
  job_done: "clientNotes",
  bill_reminder: "clientReminders",
  work_starts: "clientReminders",
  weekly_update: "clientWeekly",
};

/** Emails the client on a job, if they have an address and the workspace hasn't switched it off. Never throws. */
export async function tellClient(projectId: string, kind: PortalEmailKind, news: News | (() => Promise<News | null>)): Promise<boolean> {
  if (!portalEmailReady(kind)) return false;
  try {
    const { projects, clients, organizations } = schema;
    const [row] = await getDb()
      .select({
        name: projects.name,
        token: projects.clientLinkToken,
        client: { name: clients.name, email: clients.email },
        org: { id: organizations.id, name: organizations.name, email: organizations.email, logoType: organizations.logoType, updatedAt: organizations.updatedAt, prefs: organizations.prefs },
      })
      .from(projects)
      .innerJoin(clients, eq(clients.id, projects.clientId))
      .innerJoin(organizations, eq(organizations.id, projects.organizationId))
      .where(eq(projects.id, projectId))
      .limit(1);
    if (!row?.client.email) return false;
    const off = SWITCH[kind];
    if (off && !readPrefs(row.org.prefs)[off]) return false;
    const said = typeof news === "function" ? await news() : news;
    if (!said) return false;
    const { key, ...rest } = said;
    // Every one of these says "reply to this email", so replies have to reach a person.
    const [owner] = row.org.email ? [] : await getDb().select({ email: schema.members.email }).from(schema.members).where(and(eq(schema.members.organizationId, row.org.id), eq(schema.members.role, "owner"))).orderBy(asc(schema.members.createdAt)).limit(1);
    return await sendClientPortalEmail({ kind, to: row.client.email, clientName: row.client.name, org: row.org, replyTo: row.org.email ?? owner?.email, projectName: row.name, token: row.token, idempotencyKey: key, ...rest });
  } catch (error) {
    console.error("[email] tellClient", kind, error);
    return false;
  }
}

/** The same, once the answer has gone back, so nobody waits on an email. */
export const tellClientAfter = (...args: Parameters<typeof tellClient>) => after(() => tellClient(...args));
