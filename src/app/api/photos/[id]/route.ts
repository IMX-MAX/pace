import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getMembership } from "@/server/session";

/** Serves a photo to the contractor's team, or to whoever holds that project's client link. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const token = new URL(request.url).searchParams.get("t");
  try {
    const [row] = await getDb()
      .select({ data: schema.photos.data, type: schema.photos.contentType, orgId: schema.projects.organizationId, token: schema.projects.clientLinkToken })
      .from(schema.photos)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.photos.projectId))
      .where(and(eq(schema.photos.id, id)))
      .limit(1);
    if (!row?.data) return new Response("Not found", { status: 404 });
    const allowed = token ? token === row.token : (await getMembership())?.org?.id === row.orgId;
    if (!allowed) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(row.data), {
      headers: { "Content-Type": row.type ?? "image/jpeg", "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    console.error("[photos] read failed", error);
    return new Response("Couldn't load this photo", { status: 500 });
  }
}
