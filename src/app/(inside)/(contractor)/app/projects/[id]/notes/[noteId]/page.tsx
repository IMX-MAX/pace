import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteEditor } from "@/components/notes/note-editor";
import { fmtBytes } from "@/content/worksite";
import { noteTitle } from "@/lib/markdown";
import { loadNote } from "@/server/queries/cached";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Note", robots: { index: false } };

export default async function NotePage({ params }: { params: Promise<{ id: string; noteId: string }> }) {
  const [{ id, noteId }, { org }] = await Promise.all([params, requireMember()]);
  if (!/^[0-9a-f-]{36}$/i.test(noteId)) notFound();
  const found = await loadNote(org.id, id, noteId);
  if (!found) notFound();
  const { row, others, files } = found;
  const named = others.filter((o) => o.id !== noteId).map((o) => ({ id: o.id, title: o.title || (o.start.trim() ? noteTitle(o.start) : ""), linksHere: o.linksHere }));
  const parent = named.find((o) => o.linksHere);

  return <NoteEditor id={row.note.id} project={row.project} title={row.note.title ?? ""} body={row.note.body} author={row.author} updatedAt={row.note.updatedAt.toISOString()} notes={named.map(({ id, title }) => ({ id, title }))} files={files.map((f) => ({ id: f.id, name: f.name, size: fmtBytes(f.sizeBytes) }))} parent={parent ? { id: parent.id, title: parent.title || "Untitled" } : null} />;
}
