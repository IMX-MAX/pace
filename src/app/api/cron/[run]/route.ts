import { createHash, timingSafeEqual } from "node:crypto";
import { RUNS } from "@/server/daily";
import { loopsReady } from "@/server/loops";

export const maxDuration = 300;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Called on a schedule by Vercel (see vercel.json), which sends CRON_SECRET along. Nobody else can start it. */
export async function GET(req: Request, { params }: { params: Promise<{ run: string }> }) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !timingSafeEqual(digest(req.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return new Response("Not allowed.", { status: 401 });
  const { run } = await params;
  if (run !== "daily" && run !== "friday") return new Response("Not found.", { status: 404 });
  if (!loopsReady()) return Response.json({ skipped: "Loops isn't connected yet." });
  const sent = await RUNS[run]();
  console.log("[cron]", run, sent);
  return Response.json(sent);
}
