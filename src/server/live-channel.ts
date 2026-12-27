import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/* An open page asks "anything new?" with one of these. It is signed when the page is rendered, so answering needs
   no session and no database, and nobody can ask about a workspace they weren't shown. */

export type Channel = { orgId: string; projectId: string | null };

const mac = (body: string) =>
  createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET ?? "")
    .update(`live:${body}`)
    .digest("base64url")
    .slice(0, 27);

/** The back office passes only its workspace; a client link names its one job. */
export function liveChannel(orgId: string, projectId?: string): string | null {
  if (!process.env.NEON_AUTH_COOKIE_SECRET) return null;
  const body = projectId ? `${orgId}.${projectId}` : orgId;
  return `${body}.${mac(body)}`;
}

export function readChannel(raw: string | null): Channel | null {
  const parts = raw?.split(".") ?? [];
  if (!process.env.NEON_AUTH_COOKIE_SECRET || parts.length < 2 || parts.length > 3) return null;
  const sent = Buffer.from(parts.pop()!);
  const real = Buffer.from(mac(parts.join(".")));
  if (sent.length !== real.length || !timingSafeEqual(sent, real)) return null;
  return { orgId: parts[0], projectId: parts[1] ?? null };
}
