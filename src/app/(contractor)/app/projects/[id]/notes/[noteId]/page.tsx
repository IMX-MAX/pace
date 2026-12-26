import { and, asc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteEditor } from "@/components/notes/note-editor";
import { getDb, schema } from "@/db";
import { fmtBytes } from "@/content/worksite";
import { noteTitle } from "@/lib/markdown";
import { loadFiles } from "@/server/queries/project";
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
  const n = schema.internalNotes;
  const [others, files] = await Promise.all([
    getDb()
      // The start of each note is enough to name it by.
      .select({ id: n.id, title: n.title, start: sql<string>`left(${n.body}, 400)`, linksHere: sql<boolean>`position(${`/notes/${noteId}`} in ${n.body}) > 0` })
      .from(n)
      .where(eq(n.projectId, id))
      .orderBy(asc(n.createdAt)),
    loadFiles(id, { sharedOnly: false }),
  ]);
  const named = others.filter((o) => o.id !== noteId).map((o) => ({ id: o.id, title: o.title || (o.start.trim() ? noteTitle(o.start) : ""), linksHere: o.linksHere }));
  const parent = named.find((o) => o.linksHere);

  return <NoteEditor id={row.note.id} project={row.project} title={row.note.title ?? ""} body={row.note.body} author={row.author} updatedAt={row.note.updatedAt.toISOString()} notes={named.map(({ id, title }) => ({ id, title }))} files={files.map((f) => ({ id: f.id, name: f.name, size: fmtBytes(f.sizeBytes) }))} parent={parent ? { id: parent.id, title: parent.title || "Untitled" } : null} />;
}
