import "server-only";
import { createRealtime, rawSql } from "@neon/realtime/server";
import type { SealedLiveQuery } from "@neon/realtime/client";

export type LiveThreadRow = { id: string; author: "contractor" | "client"; body: string; created_at: Date | string; member_name: string | null };

/** What the browser needs to subscribe to a job's thread; null when Realtime isn't configured. */
export type LiveThread = { url: string; sealed: SealedLiveQuery<LiveThreadRow>; renew: { projectId: string } | { token: string } };

let realtime: ReturnType<typeof createRealtime> | undefined;
// Created on first use: `next build` imports this module without runtime secrets.
function getRealtime() {
  const secret = process.env.NEON_REALTIME_SECRET;
  const db = process.env.DATABASE_URL;
  if (!secret || !db) return null;
  return (realtime ??= createRealtime({ secret, db: new URL(db).pathname.slice(1) }));
}

/** The latest 300 messages of one job. Messages hold nothing private, so this is safe for the client link. */
const threadQuery = (projectId: string) =>
  rawSql<LiveThreadRow>(
    `SELECT m.id, m.author::text AS author, m.body, m.created_at, mb.name AS member_name
       FROM messages m LEFT JOIN members mb ON mb.id = m.member_id
      WHERE m.project_id = $1
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT 300`,
    [projectId],
  );

/** Seal the thread query. Callers must have checked access to `projectId` first. */
export async function sealThread(projectId: string) {
  const rt = getRealtime();
  if (!rt) return null;
  try {
    return await rt.seal({ query: threadQuery(projectId) });
  } catch (e) {
    console.error("realtime seal failed", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function liveThread(projectId: string, renew: LiveThread["renew"]): Promise<LiveThread | null> {
  const url = process.env.NEON_REALTIME_URL;
  if (!url) return null;
  const sealed = await sealThread(projectId);
  return sealed ? { url, sealed, renew } : null;
}
