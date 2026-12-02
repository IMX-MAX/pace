import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { loadSharedRecord } from "./project";

/** Resolves a client link. The token is the only credential, so nothing private is loaded here. */
export async function loadPortal(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const db = getDb();
  const [project] = await db.select({ id: schema.projects.id, orgId: schema.projects.organizationId }).from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
  if (!project) return null;
  const [record, [org], [owner]] = await Promise.all([
    loadSharedRecord(project.id),
    db.select({ name: schema.organizations.name }).from(schema.organizations).where(eq(schema.organizations.id, project.orgId)).limit(1),
    db.select({ name: schema.members.name, email: schema.members.email }).from(schema.members).where(eq(schema.members.organizationId, project.orgId)).orderBy(asc(schema.members.createdAt)).limit(1),
  ]);
  if (!record || !org) return null;
  return { ...record, org, contractor: owner ?? null, token };
}

export type Portal = NonNullable<Awaited<ReturnType<typeof loadPortal>>>;
