import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/* An open page asks "anything new?" with one of these. It is signed when the page is rendered and runs out within two days,
   so nobody can ask about a workspace they weren't shown. A workspace's own channel also needs its team's sign-in (see
   /api/live). A client link has no sign-in, so there the signature is what's checked. The answer is only ever a version stamp. */

export type Channel = { orgId: string; projectId: string | null };

const mac = (body: string) =>
  createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET ?? "")
    .update(`live:${body}`)
    .digest("base64url")
    .slice(0, 27);

const today = () => Math.floor(Date.now() / 864e5);

/** The back office passes only its workspace; a client link names its one job. */
export function liveChannel(orgId: string, projectId?: string): string | null {
  if (!process.env.NEON_AUTH_COOKIE_SECRET) return null;
  const body = [orgId, ...(projectId ? [projectId] : []), today().toString(36)].join(".");
  return `${body}.${mac(body)}`;
}

export function readChannel(raw: string | null): Channel | null {
  const parts = raw?.split(".") ?? [];
  if (!process.env.NEON_AUTH_COOKIE_SECRET || parts.length < 3 || parts.length > 4) return null;
  const sent = Buffer.from(parts.pop()!);
  const real = Buffer.from(mac(parts.join(".")));
  if (sent.length !== real.length || !timingSafeEqual(sent, real)) return null;
  const age = today() - parseInt(parts.pop()!, 36);
  if (age !== 0 && age !== 1) return null;
  return { orgId: parts[0], projectId: parts[1] ?? null };
}
