"use client";

import { Select } from "@/components/ui/select";
import { IconAlertCircleFilled, IconCamera, IconPhotoPlus } from "@/lib/icons";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { postPhoto } from "@/app/actions/photos";
import { useToast } from "@/components/ui/toast";

const MAX_EDGE = 1600;

/** Shrinks to 1600px JPEG in the browser so uploads stay small on site Wi‑Fi. */
async function resize(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.82));
  } finally {
    bitmap.close();
  }
}

export function PhotoForm({ projectId, phases }: { projectId: string; phases: { id: string; name: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [phaseId, setPhaseId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [over, setOver] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function upload(list: FileList | File[] | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) {
      if (list?.length) setError("Only photos can go here: JPEG, PNG or WebP.");
      return;
    }
    setError(null);
    start(async () => {
      let posted = 0;
      setProgress({ done: 0, total: files.length });
      for (const file of files) {
        let blob: Blob;
        try {
          blob = await resize(file);
        } catch {
          setError(`${file.name} isn't an image we can read.`);
          continue;
        }
        const form = new FormData();
        form.set("projectId", projectId);
        form.set("caption", caption);
        form.set("phaseId", phaseId);
        form.set("photo", new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg", lastModified: file.lastModified }));
        const result = await postPhoto(null, form).catch(() => ({ ok: false as const, error: "We couldn't reach Pace. Check your connection and try again." }));
        if (!result.ok) {
          setError(result.error);
          break;
        }
        posted++;
        setProgress({ done: posted, total: files.length });
      }
      setProgress(null);
      if (posted) {
        toast(posted > 1 ? `${posted} photos posted to the client link` : "Photo posted to the client link");
        setCaption("");
        router.refresh();
      }
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div className="pdrop-wrap">
      <div
        className="pdrop"
        data-over={over ? "" : undefined}
        data-busy={pending ? "" : undefined}
        role="button"
        tabIndex={0}
        aria-label="Add photos"
        onClick={() => !pending && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), !pending && input.current?.click())}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), !pending && upload(e.dataTransfer.files))}
      >
        <span className="pdrop__icon">{pending ? <IconCamera className="ti" size={18} aria-hidden /> : <IconPhotoPlus className="ti" size={18} aria-hidden />}</span>
        <span className="pdrop__text">
          <b>{progress ? `Posting ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : over ? "Drop to post" : "Add photos"}</b>
          <span>{progress ? "Keep this page open until it finishes." : "Drag photos here or click to choose. They go straight to the client link."}</span>
        </span>
        {progress && <span className="pdrop__bar" style={{ "--p": progress.done / progress.total } as React.CSSProperties} />}
      </div>
      <div className="pdrop__fields">
        <input className="input" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Caption for the next photos (optional)" aria-label="Caption" />
        {phases.length > 0 && <Select value={phaseId} onChange={setPhaseId} aria-label="Phase" options={[{ value: "", label: "No phase" }, ...phases.map((p) => ({ value: p.id, label: p.name }))]} />}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      {error && (
        <div className="notice" role="alert">
          <IconAlertCircleFilled className="ti" size={16} aria-hidden />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
