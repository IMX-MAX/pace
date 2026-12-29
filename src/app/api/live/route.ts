import { NextResponse, type NextRequest } from "next/server";
import { readChannel } from "@/server/live-channel";
import { cachedVersion } from "@/server/queries/live";
import { viewingAs } from "@/server/session";

const noStore = { "Cache-Control": "no-store" };

/** Polled by <LiveRefresh>. Returns a version string; the page refreshes itself when it changes. The team has to be signed in; a client link's channel is its own proof. Answers from the cache, so an open tab doesn't wake the database. */
export async function GET(req: NextRequest) {
  const channel = readChannel(req.nextUrl.searchParams.get("c"));
  if (!channel) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
  try {
    if (!channel.projectId && (await viewingAs())?.org?.id !== channel.orgId) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
    return NextResponse.json({ v: await cachedVersion(channel.orgId) }, { headers: noStore });
  } catch (err) {
    console.error("[live]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }
}
