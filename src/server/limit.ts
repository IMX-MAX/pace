import "server-only";
import { headers } from "next/headers";
import { UserError } from "./result";

/* Each server instance keeps its own count, so this slows down floods and guessing rather than counting exactly.
   Anything that must be exact, like the AI allowance, is counted in the database instead. */
const seen = new Map<string, number[]>();

/** Counts one try. False once `most` have happened within the last `minutes`. */
export function allow(key: string, most: number, minutes: number) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, at] of seen) if (now - at[at.length - 1] > 3_600_000) seen.delete(k);
  const recent = (seen.get(key) ?? []).filter((t) => now - t < minutes * 60_000);
  if (recent.length >= most) return false;
  seen.set(key, [...recent, now]);
  return true;
}

export function limit(key: string, most: number, minutes: number, message = "That's a lot at once. Wait a few minutes, then try again.") {
  if (!allow(key, most, minutes)) throw new UserError(message);
}

export const ipOf = (h: Headers) => h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
export const visitorIp = async () => ipOf(await headers());
