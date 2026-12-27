"use client";

import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { lookUpProduct } from "@/app/actions/products";
import { IconLink, IconPhotoPlus, IconX } from "@/lib/icons";
import { resizePhoto } from "@/lib/resize-photo";

const EDGE = 1000;
type Note = { tone: "ok" | "bad" | "busy"; text: string } | null;

/** One thing the client could pick. Paste a store link and Pace fills in the rest, or type it and add a photo. */
export function OptionRow({ n, example, onRemove }: { n: number; example?: [string, string]; onRemove?: () => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [url, setUrl] = useState("");
  const [picture, setPicture] = useState<string | null>(null);
  const [note, setNote] = useState<Note>(null);
  const file = useRef<HTMLInputElement>(null);
  const latest = useRef(0);
  const busy = note?.tone === "busy";

  useEffect(() => () => void (picture && URL.revokeObjectURL(picture)), [picture]);

  /** The picture that gets sent is the one the browser just redrew, never the file as it came. */
  async function show(from: Blob) {
    const small = await resizePhoto(from, EDGE, "option.jpg");
    const carry = new DataTransfer();
    carry.items.add(small);
    file.current!.files = carry.files;
    setPicture(URL.createObjectURL(small));
  }
  function clear() {
    if (file.current) file.current.value = "";
    setPicture(null);
  }
  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    if (!chosen) return clear();
    await show(chosen).catch(() => (clear(), setNote({ tone: "bad", text: "We can't read that photo. Try a JPEG or PNG." })));
  }
  async function read(link: string) {
    if (!link.trim() || busy) return;
    const turn = ++latest.current;
    setNote({ tone: "busy", text: "Reading that page…" });
    const r = await lookUpProduct(link).catch(() => ({ ok: false as const, error: "We couldn't reach Pace. Check your connection and try again." }));
    if (turn !== latest.current) return;
    if (!r.ok) return setNote({ tone: "bad", text: r.error });
    const p = r.data;
    setUrl(p.url);
    if (p.name) setName(p.name);
    if (p.price) setPrice(p.price);
    let missing = p.missing;
    if (p.picture)
      await fetch(p.picture)
        .then((x) => x.blob())
        .then(show)
        .catch(() => (missing = [...missing, "a photo"]));
    setNote(missing.length ? { tone: "bad", text: `Add ${missing.join(" and ")}.` } : { tone: "ok", text: `Filled in from ${p.store}. Check that the price covers your labour too.` });
  }

  return (
    <fieldset className="opt" data-busy={busy ? "" : undefined}>
      <legend className="sr-only">Option {n}</legend>
      <label className="opt__photo" data-filled={picture ? "" : undefined}>
        <input ref={file} type="file" name="optionPhoto" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Photo of option ${n}`} onChange={choose} />
        {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
        {picture ? <img src={picture} alt="" /> : <><IconPhotoPlus size={18} aria-hidden /><span>Photo</span></>}
      </label>
      <div className="opt__fields">
        <input className="input" name="optionName" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={example?.[0] ?? "Another option"} aria-label={`Name of option ${n}`} />
        <span className="opt__price"><input className="input num" name="optionPrice" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder={example?.[1] ?? "0"} aria-label={`Price of option ${n}`} /></span>
        <button type="button" className="icon-btn" aria-label={`Remove option ${n}`} disabled={!onRemove} onClick={onRemove}><IconX className="ti" size={14} aria-hidden /></button>
        <div className="opt__link">
          <IconLink size={15} aria-hidden />
          <input
            name="optionUrl"
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onPaste={(e) => {
              const link = e.clipboardData.getData("text").trim();
              if (!/^(https?:\/\/|www\.)\S+$/i.test(link)) return;
              e.preventDefault();
              const full = link.startsWith("www.") ? `https://${link}` : link;
              setUrl(full);
              void read(full);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void read(url))}
            maxLength={2000}
            placeholder="Paste a store link to fill this in"
            aria-label={`Store link for option ${n}`}
          />
          {url && !busy && !note && <button type="button" onClick={() => read(url)}>Fill in</button>}
        </div>
        {note && <p className="opt__note" data-tone={note.tone} role="status">{note.text}</p>}
      </div>
    </fieldset>
  );
}
