"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { IconInfo } from "@/lib/icons";

/** An explanation that stays out of the way behind an "i". Click or tap to read it; Escape or a tap elsewhere puts it back. */
export function InfoTip({ children, label = "More about this" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    // Keep the note on the screen, wherever its button happens to sit.
    const el = note.current!;
    el.style.marginLeft = "0px";
    const box = el.getBoundingClientRect();
    const past = box.right - (window.innerWidth - 12);
    if (past > 0) el.style.marginLeft = `${-past}px`;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Only the note closes, not the dialog or panel it sits in.
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  return (
    <span className="tip" ref={root}>
      <button type="button" className="tip__btn" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        <IconInfo className="ti" size={16} aria-hidden />
      </button>
      <span ref={note} id={id} role="note" className="tip__note" data-open={open || undefined}>
        {children}
      </span>
    </span>
  );
}
