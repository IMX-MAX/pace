import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Company logos are public: they appear on client links, which have no account. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [org] = await getDb().select({ data: schema.organizations.logoData, type: schema.organizations.logoType }).from(schema.organizations).where(eq(schema.organizations.id, id)).limit(1);
  if (!org?.data || !org.type) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(org.data), { headers: { "Content-Type": org.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" } });
}
