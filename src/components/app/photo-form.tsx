"use client";

import { IconAlertCircleFilled, IconCamera } from "@tabler/icons-react";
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
  const [pending, start] = useTransition();
  const toast = useToast();

  function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    start(async () => {
      for (const file of Array.from(files)) {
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
        const result = await postPhoto(null, form);
        if (!result.ok) {
          setError(result.error);
          return;
        }
      }
      toast(files.length > 1 ? `${files.length} photos posted to the client link` : "Photo posted to the client link");
      setCaption("");
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <input className="input" style={{ flex: "1 1 200px" }} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Caption, e.g. Drywall up in the kitchen" aria-label="Caption" />
        {phases.length > 0 && (
          <select className="input" style={{ flex: "0 1 180px" }} value={phaseId} onChange={(e) => setPhaseId(e.target.value)} aria-label="Phase">
            <option value="">No phase</option>
            {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        <button type="button" className="btn btn--outline" onClick={() => input.current?.click()} disabled={pending}>
          <IconCamera className="ti" size={16} aria-hidden />
          {pending ? "Posting…" : "Post photos"}
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>
      {error && (
        <div className="notice" role="alert">
          <IconAlertCircleFilled className="ti" size={16} aria-hidden />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
