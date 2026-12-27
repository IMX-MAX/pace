import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { officeOrg } from "@/server/session";

const VIEWABLE = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

/** Opens a job file for the contractor's team, or for the holder of the client link when the file is shared. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return missing();
  const token = new URL(request.url).searchParams.get("t");
  try {
    const f = schema.projectFiles;
    const db = getDb();
    const [row] = await db
      .select({ name: f.name, type: f.contentType, shared: f.shared, orgId: schema.projects.organizationId, token: schema.projects.clientLinkToken })
      .from(f)
      .innerJoin(schema.projects, eq(schema.projects.id, f.projectId))
      .where(eq(f.id, id))
      .limit(1);
    if (!row) return missing();
    const allowed = (token !== null && row.shared && token === row.token) || (await officeOrg())?.id === row.orgId;
    if (!allowed) return missing();
    const [file] = await db.select({ data: f.data }).from(f).where(eq(f.id, id)).limit(1);
    if (!file) return missing();
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": row.type,
        "Content-Disposition": `${VIEWABLE.has(row.type) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(row.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    console.error("[files] read failed", error);
    return new Response("Couldn't load this file", { status: 500 });
  }
}
