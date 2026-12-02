"use client";

import { createContext, createElement, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { MenuAction } from "./context-menu";

type Selection = { selected: string[]; has: (id: string) => boolean; set: (ids: string[]) => void; clear: () => void };
const Ctx = createContext<Selection>({ selected: [], has: () => false, set: () => {}, clear: () => {} });
export const useSelection = () => useContext(Ctx);

const SKIP = "button, input, textarea, select, label, [contenteditable=true], [data-no-marquee], .menu, .dialog";
const KEEP = ".menu, .dialog, .scrim, .sel-bar, [data-select-id]";

/**
 * Drag on a list to box-select its `[data-select-id]` rows. Ctrl/⌘-click toggles one row and
 * Shift-click selects a range. Escape or a click elsewhere clears.
 */
export function SelectionArea({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" }) {
  const [selected, setSelected] = useState<string[]>([]);
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const anchor = useRef<string | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  const set = useCallback((ids: string[]) => setSelected(ids), []);
  const clear = useCallback(() => setSelected([]), []);
  const value = useMemo<Selection>(() => ({ selected, has: (id) => selected.includes(id), set, clear }), [selected, set, clear]);

  const rows = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-select-id]") ?? [])];

  useEffect(() => {
    if (!selected.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".menu[data-open], .dialog[data-open]")) clear();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!root.current?.contains(t) && !t.closest(KEEP)) clear();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [selected.length, clear]);

  useEffect(() => () => cleanup.current?.(), []);

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest(SKIP)) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const additive = e.ctrlKey || e.metaKey || e.shiftKey;
    const base = additive ? selected : [];
    let active = false;

    const move = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!active) {
        active = true;
        document.body.classList.add("is-marquee");
        window.getSelection()?.removeAllRanges();
      }
      ev.preventDefault();
      const l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY), r = Math.max(x0, ev.clientX), b = Math.max(y0, ev.clientY);
      const el = box.current;
      if (el) el.style.cssText = `display:block;left:${l}px;top:${t}px;width:${r - l}px;height:${b - t}px`;
      const hit = rows()
        .filter((row) => {
          const rr = row.getBoundingClientRect();
          return rr.left < r && rr.right > l && rr.top < b && rr.bottom > t;
        })
        .map((row) => row.dataset.selectId!);
      setSelected([...new Set([...base, ...hit])]);
    };
    const swallow = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    const up = () => {
      done();
      if (!active) return;
      window.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    };
    const done = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", done);
      document.body.classList.remove("is-marquee");
      if (box.current) box.current.style.display = "none";
      cleanup.current = null;
    };
    cleanup.current?.();
    cleanup.current = done;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", done);
  }

  function onClickCapture(e: React.MouseEvent) {
    const row = (e.target as HTMLElement).closest<HTMLElement>("[data-select-id]");
    if (!row || !(e.ctrlKey || e.metaKey || e.shiftKey) || (e.target as HTMLElement).closest(SKIP)) return;
    e.preventDefault();
    e.stopPropagation();
    const id = row.dataset.selectId!;
    if (e.shiftKey && anchor.current) {
      const ids = rows().map((r) => r.dataset.selectId!);
      const [a, b] = [ids.indexOf(anchor.current), ids.indexOf(id)].sort((x, y) => x - y);
      if (a >= 0) return setSelected([...new Set([...selected, ...ids.slice(a, b + 1)])]);
    }
    anchor.current = id;
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  return (
    <Ctx.Provider value={value}>
      {createElement(as, { ref: root, className: `sel-area ${className ?? ""}`, onPointerDown, onClickCapture, "data-selecting": selected.length ? "" : undefined }, children)}
      <div ref={box} className="marquee" aria-hidden />
    </Ctx.Provider>
  );
}

/** Floating bar with bulk actions while anything is selected. */
export function SelectionBar({ actions, noun }: { actions: (ids: string[]) => MenuAction[]; noun: [string, string] }) {
  const { selected, clear } = useSelection();
  const [last, setLast] = useState(selected);
  if (selected.length && selected !== last) setLast(selected);
  const ids = selected.length ? selected : last;
  return (
    <div className="sel-bar" data-open={selected.length ? "" : undefined} role="toolbar" aria-label="Selection" inert={!selected.length}>
      <span className="sel-bar__count num">
        {ids.length} {ids.length === 1 ? noun[0] : noun[1]}
      </span>
      {ids.length > 0 &&
        actions(ids).map((a) => (
          <button key={a.label} type="button" className={`btn btn--sm ${a.danger ? "btn--ghost sel-bar__danger" : "btn--ghost"}`} disabled={a.disabled} onClick={() => void a.onSelect?.()}>
            {a.icon && createElement(a.icon, { className: "ti", size: 14, "aria-hidden": true })}
            {a.label}
          </button>
        ))}
      <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
        Clear
      </button>
    </div>
  );
}
