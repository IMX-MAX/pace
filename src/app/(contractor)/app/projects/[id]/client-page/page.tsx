import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageEditor } from "@/components/client-page/page-editor";
import { readPrefs } from "@/content/preferences";
import { readPage, type SectionKey } from "@/lib/client-page";
import { loadFiles, loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Client page", robots: { index: false } };

export default async function ClientPageEditor({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org, member }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  if (member.role === "viewer") redirect(`/app/projects/${id}`);
  const [r, files] = await Promise.all([loadSharedRecord(id), loadFiles(id, { sharedOnly: false })]);
  if (!r) notFound();
  const prefs = readPrefs(org.prefs);
  // A part can be off for every job. The editor says so, and doesn't pretend its switch works.
  const off: SectionKey[] = [
    ...(org.portalShowPhotos && prefs.photos ? [] : (["photos"] as const)),
    ...(org.portalShowTimeline ? [] : (["timeline"] as const)),
    ...(org.portalShowHistory ? [] : (["history"] as const)),
  ];
  return (
    <PageEditor
      projectId={id}
      projectName={r.project.name}
      token={r.project.clientLinkToken}
      first={r.client?.name.split(" ")[0] ?? "your client"}
      published={readPage(r.project.clientPage)}
      draft={r.project.clientPageDraft ? readPage(r.project.clientPageDraft) : null}
      off={off}
      photos={r.photos.map((p) => ({ id: p.id, caption: p.caption }))}
      files={files.map((f) => ({ id: f.id, name: f.name, shared: Boolean(f.shared) }))}
    />
  );
}
