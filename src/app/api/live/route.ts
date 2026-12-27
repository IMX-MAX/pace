import { NextResponse, type NextRequest } from "next/server";
import { readChannel } from "@/server/live-channel";
import { cachedVersion } from "@/server/queries/live";

const noStore = { "Cache-Control": "no-store" };

/** Polled by <LiveRefresh>. Returns a version string; the page refreshes itself when it changes. Answers from the cache, so an open tab doesn't wake the database. */
export async function GET(req: NextRequest) {
  const channel = readChannel(req.nextUrl.searchParams.get("c"));
  if (!channel) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
  try {
    return NextResponse.json({ v: await cachedVersion(channel.orgId) }, { headers: noStore });
  } catch (err) {
    console.error("[live]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }
}
