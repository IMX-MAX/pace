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
    const el = note.current!;
    // The top layer, so a card that clips its contents can't cut the note off.
    el.showPopover();
    const by = root.current!.getBoundingClientRect();
    const { width, height } = el.getBoundingClientRect();
    const below = by.bottom + 6;
    el.style.left = `${Math.max(12, Math.min(by.left - 8, window.innerWidth - width - 12))}px`;
    el.style.top = `${below + height > window.innerHeight - 12 ? by.top - height - 6 : below}px`;
    // The last of a scroll can land just after the tap, so only close once the button has really moved.
    const close = () => setOpen(false);
    const leave = () => Math.abs((root.current?.getBoundingClientRect().top ?? 0) - by.top) > 4 && setOpen(false);
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Only the note closes, not the dialog or panel it sits in.
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key, true);
    window.addEventListener("scroll", leave, { capture: true, passive: true });
    window.addEventListener("resize", close);
    return () => {
      if (el.isConnected) el.hidePopover();
      window.removeEventListener("scroll", leave, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  return (
    <span className="tip" ref={root}>
      <button type="button" className="tip__btn" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        <IconInfo className="ti" size={16} aria-hidden />
      </button>
      <span ref={note} id={id} role="note" popover="manual" className="tip__note" data-open={open || undefined}>
        {children}
      </span>
    </span>
  );
}
