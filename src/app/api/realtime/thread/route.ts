import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { allow, ipOf } from "@/server/limit";
import { sealThread } from "@/server/realtime";
import { officeOrg } from "@/server/session";

const noStore = { "Cache-Control": "private, no-store" };

/** Renews a job thread's sealed live query, for a workspace member or the job's client link. */
export async function POST(req: Request) {
  if (!allow(`thread:${ipOf(req.headers)}`, 60, 5)) return Response.json({ error: "slow down" }, { status: 429, headers: noStore });
  const body = (await req.json().catch(() => null)) as { projectId?: unknown; token?: unknown } | null;
  const db = getDb();
  let projectId: string | null = null;
  if (typeof body?.token === "string" && /^[A-Za-z0-9_-]{20,64}$/.test(body.token)) {
    const [p] = await db.select({ id: schema.projects.id }).from(schema.projects).where(eq(schema.projects.clientLinkToken, body.token)).limit(1);
    projectId = p?.id ?? null;
  } else if (typeof body?.projectId === "string" && /^[0-9a-f-]{36}$/i.test(body.projectId)) {
    const org = await officeOrg();
    if (!org) return Response.json({ error: "signed out" }, { status: 401, headers: noStore });
    const [p] = await db
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(and(eq(schema.projects.id, body.projectId), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    projectId = p?.id ?? null;
  }
  if (!projectId) return Response.json({ error: "not found" }, { status: 404, headers: noStore });
  const sealed = await sealThread(projectId);
  if (!sealed) return Response.json({ error: "unavailable" }, { status: 503, headers: noStore });
  return Response.json(sealed, { headers: noStore });
}
