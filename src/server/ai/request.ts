import "server-only";
import { NextResponse } from "next/server";
import { attempt, UserError } from "@/server/result";

/** Only Pace's own pages may spend a workspace's allowance. */
export function sameSite(req: Request) {
  const from = req.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") throw new UserError("Open Pace to use this.");
}

/** Answers with the same ok/error shape as the app's actions. */
export async function answer<T>(label: string, fn: () => Promise<T>) {
  return NextResponse.json(await attempt(label, fn), { headers: { "Cache-Control": "no-store" } });
}
