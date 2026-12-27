"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { addFile } from "@/app/actions/files";
import { Field } from "@/components/app/form-dialog";
import { Select } from "@/components/ui/select";
import { FILE_TYPES, MAX_FILE_BYTES } from "@/content/worksite";
import { type CustomBlock, MAX_PICKED, safeUrl } from "@/lib/client-page";
import { IconCheck, IconPlus } from "@/lib/icons";
import type { EditorFile, EditorPhoto } from "./page-editor";

type Props = { block: CustomBlock; onPatch: (next: Partial<CustomBlock>) => void; photos: EditorPhoto[]; files: EditorFile[]; onUploaded: (f: EditorFile) => void; projectId: string; token: string };

/** The fields for one part the contractor added. */
export function BlockForm({ block: b, onPatch, photos, files, onUploaded, projectId }: Props) {
  const title = (label: string, placeholder: string) => (
    <Field label={label}><input className="input" value={b.title} maxLength={80} placeholder={placeholder} onChange={(e) => onPatch({ title: e.target.value })} /></Field>
  );

  if (b.type === "note")
    return (
      <div className="cblock__form">
        {title("Title", "Parking and site hours")}
        <Field label="Text"><textarea className="input" rows={5} maxLength={2000} value={b.text} placeholder="We're on site from 8 to 4:30. Please keep the driveway clear on weekdays." onChange={(e) => onPatch({ text: e.target.value })} /></Field>
      </div>
    );

  if (b.type === "link") {
    const bad = b.url.trim().length > 3 && !safeUrl(b.url);
    return (
      <div className="cblock__form">
        {title("Title", "Tile samples we talked about")}
        <Field label="Web address" hint={bad ? "That doesn't look like a web address yet" : undefined}><input className="input" inputMode="url" value={b.url} maxLength={500} placeholder="example.com/tiles" onChange={(e) => onPatch({ url: e.target.value })} /></Field>
      </div>
    );
  }

  if (b.type === "photos") {
    const toggle = (id: string) => onPatch({ photoIds: b.photoIds.includes(id) ? b.photoIds.filter((x) => x !== id) : [...b.photoIds, id].slice(0, MAX_PICKED) });
    return (
      <div className="cblock__form">
        {title("Title", "Before and after")}
        {photos.length ? (
          <div className="field">
            <span className="field__label">Photos, in the order you pick them</span>
            <div className="pickgrid">
              {photos.map((p) => {
                const n = b.photoIds.indexOf(p.id);
                return (
                  <button key={p.id} type="button" aria-pressed={n >= 0} aria-label={p.caption || "Photo"} disabled={n < 0 && b.photoIds.length >= MAX_PICKED} onClick={() => toggle(p.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/photos/${p.id}`} alt="" loading="lazy" draggable={false} />
                    {n >= 0 && <span aria-hidden>{n + 1}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="t-label muted">This job has no photos yet. <Link className="head-link" href={`/app/projects/${projectId}?tab=photos`}>Add some</Link>, then pick them here.</p>
        )}
      </div>
    );
  }

  return (
    <div className="cblock__form">
      {title("Title", "Your drawings")}
      <div className="field">
        <span className="field__label">File</span>
        <PickFile value={b.fileId} files={files} projectId={projectId} onPick={(fileId) => onPatch({ fileId })} onUploaded={onUploaded} />
      </div>
    </div>
  );
}

function PickFile({ value, files, projectId, onPick, onUploaded }: { value: string; files: EditorFile[]; projectId: string; onPick: (id: string) => void; onUploaded: (f: EditorFile) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const picked = files.find((f) => f.id === value);

  const upload = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setError(`${file.name} is over 4 MB.`);
    setError(null);
    start(async () => {
      const form = new FormData();
      form.set("projectId", projectId);
      form.set("kind", "other");
      form.set("file", file);
      const r = await addFile(form).catch(() => null);
      if (!r?.ok) return setError(r?.error ?? "We couldn't upload that. Check your connection and try again.");
      onUploaded({ id: r.data.id, name: file.name, shared: false });
      onPick(r.data.id);
    });
  };

  return (
    <>
      {files.length > 0 && <Select value={picked ? value : ""} onChange={onPick} aria-label="File" options={[...(picked ? [] : [{ value: "", label: "Pick a file" }]), ...files.map((f) => ({ value: f.id, label: f.name }))]} />}
      <button type="button" className="btn btn--outline btn--sm" disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
        {picked && !busy ? <IconCheck className="ti" size={14} aria-hidden /> : <IconPlus className="ti" size={14} aria-hidden />}
        {busy ? "Uploading…" : picked ? "Upload another" : "Upload a file"}
      </button>
      <input ref={input} type="file" hidden accept={Object.keys(FILE_TYPES).map((x) => `.${x}`).join(",")} onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
      {error && <span className="field__hint" role="alert">{error}</span>}
    </>
  );
}
