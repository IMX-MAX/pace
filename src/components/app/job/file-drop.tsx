"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { addFile, deleteFile, shareFile } from "@/app/actions/files";
import { ActionButton } from "@/components/app/action-button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { FILE_KINDS, FILE_TYPES, type FileKind, fmtBytes, MAX_FILE_BYTES } from "@/content/worksite";
import { IconAlertCircleFilled, IconEye, IconEyeOff, IconPlus, IconTrash } from "@/lib/icons";

/** Adds files one at a time, so a slow connection never loses the whole batch. */
export function FileDrop({ projectId }: { projectId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FileKind>("contract");
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function upload(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    setError(null);
    start(async () => {
      let added = 0;
      for (const file of files) {
        if (file.size > MAX_FILE_BYTES) {
          setError(`${file.name} is ${fmtBytes(file.size)}. Files can be up to 4 MB.`);
          continue;
        }
        setAt(file.name);
        const form = new FormData();
        form.set("projectId", projectId);
        form.set("kind", kind);
        form.set("file", file);
        const r = await addFile(form).catch(() => ({ ok: false as const, error: "We couldn't reach Pace. Check your connection and try again." }));
        if (r.ok) added++;
        else setError(r.error);
      }
      setAt(null);
      if (input.current) input.current.value = "";
      if (added) {
        toast(added > 1 ? `${added} files added. Only your team can see them` : "File added. Only you can see it");
        router.refresh();
      }
    });
  }

  return (
    <div className="pdrop-wrap">
      <div className="filedrop">
        <div
          className="pdrop"
          data-over={over ? "" : undefined}
          data-busy={pending ? "" : undefined}
          role="button"
          tabIndex={0}
          aria-label="Add files"
          onClick={() => !pending && input.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), !pending && input.current?.click())}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
          onDrop={(e) => (e.preventDefault(), setOver(false), !pending && upload(e.dataTransfer.files))}
        >
          <span className="pdrop__icon"><IconPlus className="ti" size={18} aria-hidden /></span>
          <span className="pdrop__text">
            <b>{at ? `Adding ${at}…` : over ? "Drop to add" : "Add files"}</b>
            <span>PDF, Word, Excel, drawings and images, up to 4 MB each. Private until you share them.</span>
          </span>
        </div>
        <Select value={kind} onChange={(v) => setKind(v as FileKind)} aria-label="File type" options={FILE_KINDS.map((k) => ({ value: k.value, label: k.label }))} />
      </div>
      <input ref={input} type="file" multiple hidden accept={Object.keys(FILE_TYPES).map((e) => `.${e}`).join(",")} onChange={(e) => upload(e.target.files)} />
      {error && <div className="notice" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{error}</span></div>}
    </div>
  );
}

export const FileTools = ({ id, shared }: { id: string; shared: boolean }) => (
  <>
    <ActionButton run={() => shareFile(id, !shared)} className="btn btn--ghost btn--sm">{shared ? <><IconEyeOff className="ti" size={14} aria-hidden />Hide</> : <><IconEye className="ti" size={14} aria-hidden />Share</>}</ActionButton>
    <ActionButton run={() => deleteFile(id)} className="icon-btn" label="Delete file" success="File deleted" confirm={{ title: "Delete this file?", body: "It's removed for you and your client. This can't be undone.", confirmLabel: "Delete", tone: "danger" }}><IconTrash className="ti" size={14} aria-hidden /></ActionButton>
  </>
);
