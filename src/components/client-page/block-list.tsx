"use client";

import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { type Block, type CustomBlock, sectionOf, type SectionKey } from "@/lib/client-page";
import { IconChevronDown, IconEye, IconEyeOff, IconFileText, IconGripVertical, IconLink, IconNote, IconPhoto, IconTrash } from "@/lib/icons";
import { BlockForm } from "./block-form";
import type { EditorFile, EditorPhoto } from "./page-editor";

type Props = {
  blocks: Block[];
  onChange: (blocks: Block[], id?: string) => void;
  open: string | null;
  onOpen: (id: string | null) => void;
  off: SectionKey[];
  photos: EditorPhoto[];
  files: EditorFile[];
  onUploaded: (f: EditorFile) => void;
  projectId: string;
  token: string;
};

const KIND = { note: { icon: IconNote, name: "Note" }, photos: { icon: IconPhoto, name: "Photos" }, file: { icon: IconFileText, name: "PDF or file" }, link: { icon: IconLink, name: "Link" } } as const;

const summary = (b: CustomBlock, files: EditorFile[]) =>
  b.type === "note" ? b.text || "Nothing written yet" : b.type === "photos" ? (b.photoIds.length ? `${b.photoIds.length} photo${b.photoIds.length === 1 ? "" : "s"}` : "No photos picked yet") : b.type === "file" ? (files.find((f) => f.id === b.fileId)?.name ?? "No file picked yet") : b.url || "No address yet";

/** The page's parts in order. Drag by the handle, or use the arrow keys on it. */
export function BlockList({ blocks, onChange, open, onOpen, off, photos, files, onUploaded, projectId, token }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());
  const [held, setHeld] = useState<string | null>(null);
  const [order, setOrder] = useState<Block[] | null>(null);
  const shown = order ?? blocks;

  // Rows glide to their new places instead of jumping.
  useLayoutEffect(() => {
    const now = new Map<string, number>();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const li of list.current?.children ?? []) {
      const el = li as HTMLElement;
      const id = el.dataset.id!;
      now.set(id, el.offsetTop);
      const was = tops.current.get(id);
      if (!still && was !== undefined && was !== el.offsetTop) el.animate([{ transform: `translateY(${was - el.offsetTop}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" });
      else if (!still && was === undefined && tops.current.size) el.animate([{ opacity: 0, transform: "scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
    }
    tops.current = now;
  }, [shown, open]);

  const move = (from: Block[], id: string, to: number) => {
    const at = from.findIndex((b) => b.id === id);
    const next = from.filter((b) => b.id !== id);
    next.splice(Math.max(0, Math.min(next.length, to)), 0, from[at]);
    return next;
  };

  function grab(e: PointerEvent<HTMLButtonElement>, id: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    onOpen(null);
    setHeld(id);
    let now = blocks;
    const onMove = (ev: globalThis.PointerEvent) => {
      const box = list.current!.getBoundingClientRect();
      const y = ev.clientY - box.top;
      const rows = Array.from(list.current!.children) as HTMLElement[];
      // The spot is counted among the other rows, by where their middles are.
      const to = rows.filter((r) => r.dataset.id !== id && r.offsetTop - list.current!.offsetTop + r.offsetHeight / 2 < y).length;
      if (now.findIndex((b) => b.id === id) !== to) {
        now = move(now, id, to);
        setOrder(now);
      }
      const scroller = list.current!.closest(".cpage__side");
      if (scroller) {
        const s = scroller.getBoundingClientRect();
        if (ev.clientY < s.top + 40) scroller.scrollBy(0, -8);
        else if (ev.clientY > s.bottom - 40) scroller.scrollBy(0, 8);
      }
    };
    const drop = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", drop);
      handle.removeEventListener("pointercancel", drop);
      setHeld(null);
      setOrder(null);
      if (now !== blocks) onChange(now, id);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", drop);
    handle.addEventListener("pointercancel", drop);
  }

  function nudge(e: KeyboardEvent, id: string) {
    const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    const at = blocks.findIndex((b) => b.id === id);
    if (at + by >= 0 && at + by < blocks.length) onChange(move(blocks, id, at + by), id);
  }

  const patch = (id: string, next: Partial<Block>) => onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...next } as Block) : b)), id);

  return (
    <ol ref={list} className="cblocks">
      {shown.map((b) => {
        const section = b.type === "section" ? sectionOf(b.key) : null;
        const off_ = section ? off.includes(section.key) : false;
        const hidden = off_ || (b.type === "section" && Boolean(b.hidden));
        const name = section?.label ?? ((b as CustomBlock).title || KIND[(b as CustomBlock).type].name);
        const Icon = b.type === "section" ? null : KIND[b.type].icon;
        const isOpen = open === b.id;
        return (
          <li key={b.id} data-id={b.id} className="cblock" data-hidden={hidden ? "" : undefined} data-held={held === b.id ? "" : undefined} data-custom={section ? undefined : ""}>
            <div className="cblock__row">
              <button type="button" className="cblock__grip" aria-label={`Move ${name}. Use the up and down arrow keys`} onPointerDown={(e) => grab(e, b.id)} onKeyDown={(e) => nudge(e, b.id)}><IconGripVertical className="ti" size={16} aria-hidden /></button>
              {section ? (
                <span className="cblock__text"><b className="truncate">{name}</b><span className="t-caption muted truncate">{off_ ? "Off for every job in Settings" : section.hint}</span></span>
              ) : (
                <button type="button" className="cblock__text" aria-expanded={isOpen} onClick={() => onOpen(isOpen ? null : b.id)}>
                  <b className="truncate">{Icon && <Icon className="ti" size={15} aria-hidden />}{name}</b>
                  <span className="t-caption muted truncate">{summary(b as CustomBlock, files)}</span>
                </button>
              )}
              {section ? (
                section.locked || off_ ? null : (
                  <button type="button" className="icon-btn" aria-label={hidden ? `Show ${name}` : `Hide ${name}`} title={hidden ? "Show" : "Hide"} onClick={() => patch(b.id, { hidden: !hidden || undefined } as Partial<Block>)}>
                    {hidden ? <IconEyeOff className="ti" size={16} aria-hidden /> : <IconEye className="ti" size={16} aria-hidden />}
                  </button>
                )
              ) : (
                <>
                  <button type="button" className="icon-btn" aria-label={`Remove ${name}`} title="Remove" onClick={() => onChange(blocks.filter((x) => x.id !== b.id))}><IconTrash className="ti" size={15} aria-hidden /></button>
                  <button type="button" className="icon-btn cblock__chev" aria-label={isOpen ? "Close" : `Edit ${name}`} data-open={isOpen ? "" : undefined} onClick={() => onOpen(isOpen ? null : b.id)}><IconChevronDown className="ti" size={16} aria-hidden /></button>
                </>
              )}
            </div>
            {!section && isOpen && <BlockForm block={b as CustomBlock} onPatch={(n) => patch(b.id, n as Partial<Block>)} photos={photos} files={files} onUploaded={onUploaded} projectId={projectId} token={token} />}
          </li>
        );
      })}
    </ol>
  );
}
