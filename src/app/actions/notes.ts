"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const MAX_BODY = 200_000;

async function ownedNote(noteId: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ id: schema.internalNotes.id, projectId: schema.internalNotes.projectId })
    .from(schema.internalNotes)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.internalNotes.projectId))
    .where(and(eq(schema.internalNotes.id, noteId), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That note was deleted.");
  return row;
}

/** Starts an empty note so the editor can autosave into it. */
export async function createNote(projectId: string): Promise<ActionResult<{ id: string }>> {
  return attempt("createNote", async () => {
    const { project, member } = await projectForAction(projectId);
    const [row] = await getDb().insert(schema.internalNotes).values({ projectId: project.id, authorId: member.id, title: null, body: "" }).returning({ id: schema.internalNotes.id });
    refreshRecord();
    return { id: row.id };
  });
}

export async function saveNote(noteId: string, input: { title: string; body: string }): Promise<ActionResult> {
  return attempt("saveNote", async () => {
    await ownedNote(noteId);
    const title = input.title.trim().slice(0, 140) || null;
    if (input.body.length > MAX_BODY) throw new UserError("This note is too long. Split it into two.");
    await getDb().update(schema.internalNotes).set({ title, body: input.body, updatedAt: new Date() }).where(eq(schema.internalNotes.id, noteId));
    refreshRecord();
  });
}
