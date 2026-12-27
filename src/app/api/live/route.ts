import { NextResponse, type NextRequest } from "next/server";
import { readChannel } from "@/server/live-channel";
import { cachedVersion } from "@/server/queries/live";

const noStore = { "Cache-Control": "no-store" };

/** Polled by <LiveRefresh>. Returns a version string; the page refreshes itself when it changes. Answers from the cache, so an open tab doesn't wake the database. */
export async function GET(req: NextRequest) {
  const channel = readChannel(req.nextUrl.searchParams.get("c"));
  const open = req.nextUrl.searchParams.get("project");
  if (!channel) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
  try {
    const project = channel.projectId ?? (open && /^[0-9a-f-]{36}$/i.test(open) ? open.toLowerCase() : null);
    return NextResponse.json({ v: await cachedVersion(channel.orgId, project, Boolean(channel.projectId)) }, { headers: noStore });
  } catch (err) {
    console.error("[live]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }
}
