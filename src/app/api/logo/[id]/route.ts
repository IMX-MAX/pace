import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Company logos are public: they appear on client links, which have no account. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const query = new URL(req.url).searchParams;
  const dark = query.get("mode") === "dark";
  // A versioned address never changes what it shows, so the network in front of Pace can keep it and skip the database.
  const shared = query.has("v") ? ", s-maxage=31536000" : "";
  const [row] = await getDb().select({ data: schema.organizations.logoData, type: schema.organizations.logoType, darkData: schema.organizations.logoDarkData, darkType: schema.organizations.logoDarkType }).from(schema.organizations).where(eq(schema.organizations.id, id)).limit(1);
  const org = row && dark && row.darkData && row.darkType ? { data: row.darkData, type: row.darkType } : row;
  if (!org?.data || !org.type) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(org.data), { headers: { "Content-Type": org.type, "Cache-Control": `public, max-age=31536000${shared}, immutable`, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" } });
}
