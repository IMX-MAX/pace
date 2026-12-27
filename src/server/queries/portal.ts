import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { liveThread } from "@/server/realtime";
import { loadPortalParts } from "./cached";

/** Resolves a client link. The token is the only credential, so nothing private is loaded here. */
export async function loadPortal(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const db = getDb();
  const [project] = await db.select({ id: schema.projects.id, orgId: schema.projects.organizationId }).from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
  if (!project) return null;
  const [{ record, thread, logs, files }, [org], [owner], live] = await Promise.all([
    loadPortalParts(project.orgId, project.id),
    db.select({ id: schema.organizations.id, name: schema.organizations.name, brandColor: schema.organizations.brandColor, logoType: schema.organizations.logoType, updatedAt: schema.organizations.updatedAt, welcome: schema.organizations.portalWelcome, portalShowPhotos: schema.organizations.portalShowPhotos, portalShowTimeline: schema.organizations.portalShowTimeline, portalShowHistory: schema.organizations.portalShowHistory, portalShowContact: schema.organizations.portalShowContact, phone: schema.organizations.phone, email: schema.organizations.email, website: schema.organizations.website, taxNumber: schema.organizations.taxNumber, terms: schema.organizations.terms, prefs: schema.organizations.prefs }).from(schema.organizations).where(eq(schema.organizations.id, project.orgId)).limit(1),
    db.select({ name: schema.members.name, email: schema.members.email }).from(schema.members).where(eq(schema.members.organizationId, project.orgId)).orderBy(asc(schema.members.createdAt)).limit(1),
    liveThread(project.id, { token }),
  ]);
  if (!record || !org) return null;
  return { ...record, org, contractor: owner ?? null, token, thread, live, logs, files };
}

export type Portal = NonNullable<Awaited<ReturnType<typeof loadPortal>>>;
