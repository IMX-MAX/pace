import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb, schema } from "@/db";
import { orgVersion, projectVersion } from "@/server/queries/live";
import { projectInOrg } from "@/server/queries/project";
import { getMembership } from "@/server/session";

const noStore = { "Cache-Control": "no-store" };

/** Polled by <LiveRefresh>. Returns a version string; the page refreshes itself when it changes. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const project = req.nextUrl.searchParams.get("project");
  try {
    if (token) {
      if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
      const [row] = await getDb().select({ id: schema.projects.id }).from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
      if (!row) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
      return NextResponse.json({ v: await projectVersion(row.id) }, { headers: noStore });
    }
    const m = await getMembership().catch(() => null);
    if (!m?.org) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
    const parts = [await orgVersion(m.org.id)];
    if (project && /^[0-9a-f-]{36}$/i.test(project) && (await projectInOrg(m.org.id, project))) parts.push(await projectVersion(project));
    return NextResponse.json({ v: parts.join(".") }, { headers: noStore });
  } catch (err) {
    console.error("[live]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }
}
