"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { savePhotoMarks } from "@/app/actions/photos";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { IconArrowBackUp, IconArrowUpRight, IconCircle, IconPencil, IconTrash, IconTypography } from "@/lib/icons";
import { inkOn, type Mark, MARK_COLORS, MARK_WIDTH, type MarkColor, type Marks, MAX_MARKS, MAX_NOTE } from "@/lib/marks";
import { MarksLayer } from "./marks-layer";

type Tool = Mark["kind"];
const TOOLS: { id: Tool; label: string; icon: typeof IconCircle }[] = [
  { id: "circle", label: "Circle", icon: IconCircle },
  { id: "arrow", label: "Arrow", icon: IconArrowUpRight },
  { id: "pen", label: "Draw", icon: IconPencil },
  { id: "note", label: "Note", icon: IconTypography },
];
const COLOR_NAMES: Record<MarkColor, string> = { "#ff391a": "Red", "#ffd21f": "Yellow", "#38bdf8": "Blue", "#ffffff": "White" };

type Props = { id: string; src: string; title: string; first: string; start: Marks | null; shared: boolean; onClose: () => void; onSaved: () => void };

/** Draws over a photo: circles, arrows, freehand and short notes. Saved beside the photo, which stays as it was. */
export function PhotoMarker({ id, src, title, first, start, shared: wasShared, onClose, onSaved }: Props) {
  const [height, setHeight] = useState(start?.height ?? 750);
  const [items, setItems] = useState<Mark[]>(start?.items ?? []);
  const [past, setPast] = useState<Mark[][]>([]);
  const [draft, setDraft] = useState<Mark | null>(null);
  const [writing, setWriting] = useState<{ x: number; y: number; text: string } | null>(null);
  const [tool, setTool] = useState<Tool>("circle");
  const [color, setColor] = useState<MarkColor>("#ff391a");
  const [shared, setShared] = useState(wasShared);
  const [pending, begin] = useTransition();
  const from = useRef<[number, number] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const ask = useConfirm();
  const dirty = past.length > 0 || shared !== wasShared;

  function change(next: Mark[]) {
    if (next.length > MAX_MARKS) return toast("That's as much as fits on one photo.");
    setPast((p) => [...p, items]);
    setItems(next);
  }
  const undo = () => {
    if (!past.length) return;
    setItems(past[past.length - 1]);
    setPast(past.slice(0, -1));
  };
  const leave = async () => {
    if (!dirty || (await ask({ title: "Leave without saving?", body: "What you just drew won't be kept.", confirmLabel: "Leave", tone: "danger" }))) onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector(".dialog[data-open]") || (e.target as HTMLElement).closest("input")) return;
      if (e.key === "Escape") void leave();
      else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey)) (e.preventDefault(), undo());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => root.current?.focus(), []);

  const point = (e: PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = MARK_WIDTH / r.width;
    const clamp = (v: number, most: number) => Math.round(Math.max(0, Math.min(most, v)) * 10) / 10;
    return [clamp((e.clientX - r.left) * k, MARK_WIDTH), clamp((e.clientY - r.top) * k, height)];
  };

  function down(e: PointerEvent) {
    if (e.button || !e.isPrimary || writing) return;
    const at = point(e);
    if (tool === "note") {
      // Without this the browser moves focus to the photo and the box closes as it opens.
      e.preventDefault();
      setWriting({ x: at[0], y: Math.min(at[1], height - 50), text: "" });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = at;
    setDraft(tool === "pen" ? { kind: "pen", points: at, color } : null);
  }
  function move(e: PointerEvent) {
    if (!from.current) return;
    const at = point(e);
    const [x, y] = from.current;
    if (tool === "circle") setDraft({ kind: "circle", x: (x + at[0]) / 2, y: (y + at[1]) / 2, rx: Math.abs(at[0] - x) / 2, ry: Math.abs(at[1] - y) / 2, color });
    else if (tool === "arrow") setDraft({ kind: "arrow", from: [x, y], to: at, color });
    else
      setDraft((d) => {
        if (d?.kind !== "pen" || d.points.length >= 798) return d;
        const [px, py] = d.points.slice(-2);
        return Math.hypot(at[0] - px, at[1] - py) < 5 ? d : { ...d, points: [...d.points, ...at] };
      });
  }
  function up() {
    const at = from.current;
    from.current = null;
    setDraft(null);
    if (!at) return;
    // A tap with the circle drops one that size of a thumb, so nobody has to drag on a phone.
    if (tool === "circle" && (!draft || (draft.kind === "circle" && draft.rx + draft.ry < 16))) change([...items, { kind: "circle", x: at[0], y: at[1], rx: 80, ry: 80, color }]);
    else if (draft?.kind === "circle") change([...items, draft]);
    else if (draft?.kind === "arrow" && Math.hypot(draft.to[0] - draft.from[0], draft.to[1] - draft.from[1]) > 24) change([...items, draft]);
    else if (draft?.kind === "pen" && draft.points.length >= 4) change([...items, draft]);
  }
  function write() {
    const text = writing?.text.trim();
    if (writing && text) change([...items, { kind: "note", x: writing.x, y: writing.y, text, color }]);
    setWriting(null);
  }
  const save = () =>
    begin(async () => {
      const text = writing?.text.trim();
      const all = writing && text ? [...items, { kind: "note" as const, x: writing.x, y: writing.y, text, color }] : items;
      const r = await savePhotoMarks(id, { height, items: all }, shared).catch(() => ({ ok: false as const, error: "We couldn't reach Pace. Check your connection and try again." }));
      if (!r.ok) return void toast(r.error);
      toast(r.message ?? "Saved");
      onSaved();
    });

  const right = writing !== null && writing.x > 620;
  return createPortal(
    <div ref={root} className="marker" role="dialog" aria-modal="true" aria-label={`Draw on ${title}`} tabIndex={-1}>
      <header className="marker__bar">
        <button type="button" className="marker__plain" onClick={leave}>Cancel</button>
        <span className="spacer" />
        <button type="button" className="lightbox__btn" onClick={undo} disabled={!past.length} aria-label="Undo"><IconArrowBackUp className="ti" size={18} aria-hidden /></button>
        <button type="button" className="lightbox__btn" onClick={() => change([])} disabled={!items.length} aria-label="Remove the whole drawing"><IconTrash className="ti" size={18} aria-hidden /></button>
        <button type="button" className="marker__save" onClick={save} disabled={pending || (!dirty && !writing)}>{pending ? "Saving…" : "Save"}</button>
      </header>
      <div className="marker__stage">
        <div className="marker__photo" style={{ "--r": MARK_WIDTH / height } as CSSProperties} data-tool={tool} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => ((from.current = null), setDraft(null))}>
          {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
          <img src={src} alt={title} draggable={false} onLoad={(e) => setHeight(Math.round((e.currentTarget.naturalHeight / e.currentTarget.naturalWidth) * MARK_WIDTH))} />
          <MarksLayer marks={{ height, items: draft ? [...items, draft] : items }} />
          {writing && (
            <input
              // eslint-disable-next-line jsx-a11y/no-autofocus -- it opens because you tapped to write there
              autoFocus
              className="marker__note"
              aria-label="Note"
              placeholder="Write a note"
              maxLength={MAX_NOTE}
              value={writing.text}
              onChange={(e) => setWriting({ ...writing, text: e.target.value })}
              onBlur={write}
              onKeyDown={(e) => {
                if (e.key === "Enter") write();
                else if (e.key === "Escape") setWriting(null);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              style={{ top: `${(writing.y / height) * 100}%`, [right ? "right" : "left"]: `${(right ? MARK_WIDTH - writing.x : writing.x) / 10}%`, background: color, color: inkOn(color) }}
            />
          )}
        </div>
      </div>
      <footer className="marker__tools">
        <div className="marker__group" role="radiogroup" aria-label="Tool">
          {TOOLS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={tool === t.id} onClick={() => setTool(t.id)}><t.icon size={19} aria-hidden /><span>{t.label}</span></button>
          ))}
        </div>
        <div className="marker__group marker__colors" role="radiogroup" aria-label="Colour">
          {MARK_COLORS.map((c) => <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={COLOR_NAMES[c]} onClick={() => setColor(c)} style={{ "--c": c } as CSSProperties} />)}
        </div>
        <label className="marker__share">{first} sees this<input type="checkbox" className="switch-input" checked={shared} onChange={(e) => setShared(e.target.checked)} /></label>
      </footer>
    </div>,
    document.body,
  );
}
