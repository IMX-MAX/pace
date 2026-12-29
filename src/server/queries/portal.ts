import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import { liveThread } from "@/server/realtime";
import { orgTag } from "../revalidate";
import { loadPortalParts } from "./cached";
import { cachedVersion } from "./live";

/** The job and company behind a client link. Making a new link is a save, so the old one stops working right away. */
async function loadLink(token: string) {
  "use cache: remote";
  const db = getDb();
  const [project] = await db.select({ id: schema.projects.id, orgId: schema.projects.organizationId }).from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
  if (!project) {
    cacheLife("seconds");
    return null;
  }
  cacheTag(orgTag(project.orgId));
  cacheLife({ stale: 300, revalidate: 86_400, expire: 7 * 86_400 });
  const [[org], [owner]] = await Promise.all([
    db.select({ id: schema.organizations.id, name: schema.organizations.name, brandColor: schema.organizations.brandColor, logoType: schema.organizations.logoType, updatedAt: schema.organizations.updatedAt, welcome: schema.organizations.portalWelcome, portalShowPhotos: schema.organizations.portalShowPhotos, portalShowTimeline: schema.organizations.portalShowTimeline, portalShowHistory: schema.organizations.portalShowHistory, portalShowContact: schema.organizations.portalShowContact, phone: schema.organizations.phone, email: schema.organizations.email, website: schema.organizations.website, taxNumber: schema.organizations.taxNumber, terms: schema.organizations.terms, prefs: schema.organizations.prefs }).from(schema.organizations).where(eq(schema.organizations.id, project.orgId)).limit(1),
    db.select({ name: schema.members.name, email: schema.members.email }).from(schema.members).where(eq(schema.members.organizationId, project.orgId)).orderBy(asc(schema.members.createdAt)).limit(1),
  ]);
  return { project, org, owner };
}

/** Resolves a client link. The token is the only credential, so nothing private is loaded here. */
export async function loadPortal(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const link = await loadLink(token);
  if (!link) return null;
  const { project, org, owner } = link;
  const version = await cachedVersion(project.orgId);
  const [{ record, thread, logs, files }, live] = await Promise.all([loadPortalParts(project.orgId, project.id), liveThread(project.id, { token })]);
  if (!record || !org) return null;
  const { quote, invoice, client } = record;
  const { id, organizationId, name, address, art, clientHeadline, clientPage, finishesOn, startsOn } = record.project;
  return {
    ...record,
    // Named one by one, so something added to a job, a client or a draft later never reaches this page by accident.
    project: { id, organizationId, name, address, art, clientHeadline, clientPage, finishesOn, startsOn },
    client: client && { name: client.name, email: client.email, phone: client.phone },
    quote: quote?.status === "draft" ? null : quote,
    invoice: invoice?.status === "draft" ? null : invoice,
    version, org, contractor: owner ?? null, token, thread, live, logs, files,
  };
}

export type Portal = NonNullable<Awaited<ReturnType<typeof loadPortal>>>;
