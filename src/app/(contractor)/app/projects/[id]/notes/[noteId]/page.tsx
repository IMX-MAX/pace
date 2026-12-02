import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteEditor } from "@/components/notes/note-editor";
import { getDb, schema } from "@/db";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Note", robots: { index: false } };

export default async function NotePage({ params }: { params: Promise<{ id: string; noteId: string }> }) {
  const [{ id, noteId }, { org }] = await Promise.all([params, requireMember()]);
  if (!/^[0-9a-f-]{36}$/i.test(noteId)) notFound();
  const [row] = await getDb()
    .select({ note: schema.internalNotes, project: { id: schema.projects.id, name: schema.projects.name }, author: schema.members.name })
    .from(schema.internalNotes)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.internalNotes.projectId))
    .leftJoin(schema.members, eq(schema.members.id, schema.internalNotes.authorId))
    .where(and(eq(schema.internalNotes.id, noteId), eq(schema.projects.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) notFound();
  return <NoteEditor id={row.note.id} project={row.project} title={row.note.title ?? ""} body={row.note.body} author={row.author} updatedAt={row.note.updatedAt.toISOString()} />;
}
