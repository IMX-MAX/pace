import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getMembership } from "@/server/session";

/** Serves a scanned receipt image to the contractor's team only. Receipts never reach the client link. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  try {
    const [row] = await getDb()
      .select({ data: schema.receipts.imageData, type: schema.receipts.imageType, orgId: schema.projects.organizationId })
      .from(schema.receipts)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.receipts.projectId))
      .where(eq(schema.receipts.id, id))
      .limit(1);
    if (!row?.data || (await getMembership())?.org?.id !== row.orgId) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.type ?? "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox" } });
  } catch (error) {
    console.error("[receipts] read failed", error);
    return new Response("Couldn't load this receipt", { status: 500 });
  }
}
