"use client";

import { IconPhotoUp, IconTrash } from "@/lib/icons";
import { useEffect, useRef, useState } from "react";
import { SAVED_EVENT } from "./settings-form";

/** Logo upload with a live preview; the file posts with the surrounding form. */
export function LogoField({ current, initials, name = "logo", hint, dark = false }: { current: string | null; initials: string; name?: string; hint?: string; dark?: boolean }) {
  const removeName = `remove${name[0].toUpperCase()}${name.slice(1)}`;
  const [preview, setPreview] = useState<string | null>(current);
  const [remove, setRemove] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const clear = () => {
      if (form.elements.namedItem(removeName)) setPreview(null);
      if (input.current) input.current.value = "";
      setRemove(false);
    };
    form.addEventListener(SAVED_EVENT, clear);
    return () => form.removeEventListener(SAVED_EVENT, clear);
    }, [removeName]);

  function pick(file: File | undefined) {
    if (!file) return;
    setRemove(false);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <div className="logo-field">
      <div className="logo-field__preview" data-dark={dark ? "" : undefined} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && !remove ? <img src={preview} alt="" /> : <span>{initials}</span>}
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => input.current?.click()}>
            <IconPhotoUp className="ti" size={16} aria-hidden />{preview && !remove ? "Replace logo" : "Upload logo"}
          </button>
          {preview && !remove && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setRemove(true); if (input.current) input.current.value = ""; }}>
              <IconTrash className="ti" size={16} aria-hidden />Remove
            </button>
          )}
        </div>
        <span className="t-caption muted">{hint ?? "PNG, JPG, WebP or SVG, up to 512 KB. Shows in your sidebar and at the top of every client link."}</span>
      </div>
      <input ref={input} type="file" name={name} accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {remove && <input type="hidden" name={removeName} value="on" />}
    </div>
  );
}
