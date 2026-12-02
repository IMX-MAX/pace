"use server";

import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { isIconKey } from "@/content/icons";
import { isJobColor } from "@/content/job-colors";
import { getDb, schema } from "@/db";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export type JobDetails = {
  id: string;
  name: string;
  address: string;
  startsOn: string;
  finishesOn: string;
  icon: string | null;
  color: string;
  client: { id: string; name: string; email: string; phone: string } | null;
  clients: { id: string; name: string; email: string | null }[];
};

/** Everything the Edit details panel needs for one job. */
export async function getJobDetails(projectId: string): Promise<JobDetails | null> {
  try {
    const { org, project } = await projectForAction(projectId, { read: true });
    const db = getDb();
    const [clients, [client]] = await Promise.all([
      db.select({ id: schema.clients.id, name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.organizationId, org.id)).orderBy(asc(schema.clients.name)),
      project.clientId ? db.select().from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1) : Promise.resolve([]),
    ]);
    return {
      id: project.id,
      name: project.name,
      address: project.address ?? "",
      startsOn: project.startsOn ?? "",
      finishesOn: project.finishesOn ?? "",
      icon: project.icon,
      color: project.color ?? "",
      client: client ? { id: client.id, name: client.name, email: client.email ?? "", phone: client.phone ?? "" } : null,
      clients,
    };
  } catch {
    return null;
  }
}

export type JobDetailsInput = {
  name: string;
  address: string;
  startsOn: string;
  finishesOn: string;
  icon: string | null;
  color: string;
  /** An existing client's id, or "new" with `newClient` filled in. */
  clientId: string;
  client: { name: string; email: string; phone: string };
};

const clean = (v: string, max: number) => v.trim().slice(0, max) || null;

/** Saves the job's name, address, dates, look and client. Editing the client updates their record everywhere. */
export async function updateJobDetails(projectId: string, input: JobDetailsInput): Promise<ActionResult> {
  return attempt(
    "updateJobDetails",
    async () => {
      const { org, project } = await projectForAction(projectId);
      const name = clean(input.name, 80);
      if (!name) throw new UserError("Give the job a name.");
      for (const d of [input.startsOn, input.finishesOn]) if (d && !DAY.test(d)) throw new UserError("Those dates don't look right.");
      if (input.startsOn && input.finishesOn && input.finishesOn < input.startsOn) throw new UserError("The finish date is before the start date.");
      const clientName = clean(input.client.name, 80);
      const clientEmail = clean(input.client.email, 254)?.toLowerCase() ?? null;
      if (clientEmail && !EMAIL.test(clientEmail)) throw new UserError("The client's email doesn't look right.");
      const clientPhone = clean(input.client.phone, 40);

      const db = getDb();
      let clientId = project.clientId;
      if (input.clientId === "new") {
        if (!clientName) throw new UserError("Add the new client's name.");
        clientId = randomUUID();
        await db.insert(schema.clients).values({ id: clientId, organizationId: org.id, name: clientName, email: clientEmail, phone: clientPhone });
      } else if (input.clientId) {
        const [found] = await db.select({ id: schema.clients.id }).from(schema.clients).where(and(eq(schema.clients.id, input.clientId), eq(schema.clients.organizationId, org.id))).limit(1);
        if (!found) throw new UserError("That client doesn't exist anymore.");
        clientId = found.id;
        if (clientName) await db.update(schema.clients).set({ name: clientName, email: clientEmail, phone: clientPhone }).where(eq(schema.clients.id, found.id));
      }
      await db
        .update(schema.projects)
        .set({
          name,
          address: clean(input.address, 160),
          startsOn: input.startsOn || null,
          finishesOn: input.finishesOn || null,
          icon: isIconKey(input.icon) ? input.icon : null,
          color: isJobColor(input.color) ? input.color : null,
          clientId,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, project.id));
      refreshRecord(project.clientLinkToken);
    },
    "Job details saved",
  );
}
