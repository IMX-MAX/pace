"use server";

import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type ClientPage, readPage } from "@/lib/client-page";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";

const p = schema.projects;

/** Keeps work in progress. The client still sees the last published page. */
export async function saveClientPageDraft(projectId: string, page: ClientPage): Promise<ActionResult> {
  return attempt("saveClientPageDraft", async () => {
    const { project } = await projectForAction(projectId);
    await getDb().update(p).set({ clientPageDraft: readPage(page) }).where(eq(p.id, project.id));
  });
}

/** Puts the draft on the client's link. Files placed on the page are shared with the client, since that's what placing them means. */
export async function publishClientPage(projectId: string, page: ClientPage): Promise<ActionResult> {
  return attempt("publishClientPage", async () => {
    const { project } = await projectForAction(projectId);
    const db = getDb();
    const [photos, files] = await Promise.all([
      db.select({ id: schema.photos.id }).from(schema.photos).where(eq(schema.photos.projectId, project.id)),
      db.select({ id: schema.projectFiles.id }).from(schema.projectFiles).where(eq(schema.projectFiles.projectId, project.id)),
    ]);
    const has = (list: { id: string }[], id: string) => list.some((x) => x.id === id);
    const clean = readPage(page);
    // Only this job's own photos and files, and nothing left empty.
    clean.blocks = clean.blocks
      .map((b) => (b.type === "photos" ? { ...b, photoIds: b.photoIds.filter((id) => has(photos, id)) } : b))
      .filter((b) => (b.type === "photos" ? b.photoIds.length > 0 : b.type === "file" ? has(files, b.fileId) : b.type === "note" ? Boolean(b.title || b.text) : true));
    const shared = clean.blocks.flatMap((b) => (b.type === "file" ? [b.fileId] : []));
    await db.batch([
      db.update(p).set({ clientPage: clean, clientPageDraft: null }).where(eq(p.id, project.id)),
      ...(shared.length ? [db.update(schema.projectFiles).set({ shared: true }).where(and(eq(schema.projectFiles.projectId, project.id), inArray(schema.projectFiles.id, shared)))] : []),
    ]);
    refreshRecord(project.clientLinkToken);
  }, "Your client's page is updated");
}

/** Drops the draft and goes back to what the client sees now. */
export async function discardClientPageDraft(projectId: string): Promise<ActionResult> {
  return attempt("discardClientPageDraft", async () => {
    const { project } = await projectForAction(projectId);
    if (!project.clientPageDraft) throw new UserError("There's nothing to undo.");
    await getDb().update(p).set({ clientPageDraft: null }).where(eq(p.id, project.id));
    refreshRecord();
  }, "Back to what your client sees");
}
