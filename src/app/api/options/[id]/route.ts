import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { officeOrg } from "@/server/session";

/** The picture on a product choice, for the contractor's team or whoever holds that job's client link. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return missing();
  const token = new URL(request.url).searchParams.get("t");
  try {
    const o = schema.selectionOptions;
    const [row] = await getDb()
      .select({ data: o.imageData, type: o.imageType, orgId: schema.projects.organizationId, token: schema.projects.clientLinkToken })
      .from(o)
      .innerJoin(schema.selections, eq(schema.selections.id, o.selectionId))
      .innerJoin(schema.projects, eq(schema.projects.id, schema.selections.projectId))
      .where(eq(o.id, id))
      .limit(1);
    if (!row?.data || !(token ? token === row.token : (await officeOrg())?.id === row.orgId)) return missing();
    return new Response(new Uint8Array(row.data), {
      headers: { "Content-Type": row.type ?? "image/jpeg", "Cache-Control": "private, max-age=604800, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    console.error("[options] read failed", error);
    return new Response("Couldn't load this picture", { status: 500 });
  }
}
