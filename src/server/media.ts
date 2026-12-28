import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import { orgTag } from "./revalidate";
import { officeOrg } from "./session";

/*
 * Pictures and files live in the database, so each one sent is data that leaves it. Who may see one, and whether their
 * browser already has it, is settled first from what's kept for the company. The file itself is only read when it has to be sent.
 */

type Kind = "photo" | "option" | "file" | "receipt";
type Facts = { orgId: string; token: string; type: string | null; name: string | null; shared: boolean };

const j = schema.projects;
const job = { orgId: j.organizationId, token: j.clientLinkToken };

async function find(kind: Kind, id: string): Promise<Facts | undefined> {
  const db = getDb();
  if (kind === "photo") {
    const t = schema.photos;
    const [r] = await db.select({ ...job, type: t.contentType }).from(t).innerJoin(j, eq(j.id, t.projectId)).where(eq(t.id, id)).limit(1);
    return r && { ...r, name: null, shared: true };
  }
  if (kind === "option") {
    const t = schema.selectionOptions;
    const [r] = await db.select({ ...job, type: t.imageType }).from(t).innerJoin(schema.selections, eq(schema.selections.id, t.selectionId)).innerJoin(j, eq(j.id, schema.selections.projectId)).where(eq(t.id, id)).limit(1);
    return r && { ...r, name: null, shared: true };
  }
  if (kind === "file") {
    const t = schema.projectFiles;
    const [r] = await db.select({ ...job, type: t.contentType, name: t.name, shared: t.shared }).from(t).innerJoin(j, eq(j.id, t.projectId)).where(eq(t.id, id)).limit(1);
    return r;
  }
  const t = schema.receipts;
  const [r] = await db.select({ ...job, type: t.imageType }).from(t).innerJoin(j, eq(j.id, t.projectId)).where(eq(t.id, id)).limit(1);
  return r && { ...r, name: null, shared: false };
}

async function facts(kind: Kind, id: string): Promise<Facts | null> {
  "use cache: remote";
  const found = await find(kind, id);
  if (!found) {
    cacheLife("seconds");
    return null;
  }
  cacheTag(orgTag(found.orgId));
  cacheLife({ stale: 300, revalidate: 86_400, expire: 7 * 86_400 });
  return found;
}

async function read(kind: Kind, id: string): Promise<Buffer | null | undefined> {
  const db = getDb();
  if (kind === "photo") return (await db.select({ d: schema.photos.data }).from(schema.photos).where(eq(schema.photos.id, id)).limit(1))[0]?.d;
  if (kind === "option") return (await db.select({ d: schema.selectionOptions.imageData }).from(schema.selectionOptions).where(eq(schema.selectionOptions.id, id)).limit(1))[0]?.d;
  if (kind === "file") return (await db.select({ d: schema.projectFiles.data }).from(schema.projectFiles).where(eq(schema.projectFiles.id, id)).limit(1))[0]?.d;
  return (await db.select({ d: schema.receipts.imageData }).from(schema.receipts).where(eq(schema.receipts.id, id)).limit(1))[0]?.d;
}

/** Sends a job's picture or file to the contractor's team, or to whoever holds the client link when it's shared with them. */
export async function sendMedia(request: Request, kind: Kind, id: string, headers: (f: Facts) => Record<string, string>) {
  const missing = () => new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return missing();
  const token = new URL(request.url).searchParams.get("t");
  try {
    const f = await facts(kind, id);
    if (!f) return missing();
    const allowed = (token !== null && f.shared && token === f.token) || (await officeOrg())?.id === f.orgId;
    if (!allowed) return missing();
    // What's saved under an id never changes, so the id is all a browser needs to know its copy is still good.
    const etag = `"${kind}-${id}"`;
    const out = { "X-Content-Type-Options": "nosniff", ETag: etag, ...headers(f) };
    if (request.headers.get("if-none-match")?.split(/,\s*/).some((t) => t.replace(/^W\//, "") === etag)) return new Response(null, { status: 304, headers: out });
    const data = await read(kind, id);
    if (!data) return missing();
    return new Response(new Uint8Array(data), { headers: { "Content-Type": f.type ?? "image/jpeg", ...out } });
  } catch (error) {
    console.error(`[media] ${kind} read failed`, error);
    return new Response("Couldn't load this file", { status: 500 });
  }
}
