"use client";

import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconChevronLeft, IconChevronRight, IconDownload, IconX } from "@/lib/icons";

export type LightboxItem = { id: string; src: string; title: string; meta?: string };

type LightboxProps = {
  items: LightboxItem[];
  index: number | null;
  onIndex: (i: number | null) => void;
  actions?: (item: LightboxItem) => ReactNode;
};

/** Full-screen photo viewer: arrows or swipe to page, click to zoom where you clicked, Esc to close. */
export function Lightbox({ items, index, onIndex, actions }: LightboxProps) {
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const open = index !== null && index < items.length;
  const item = open ? items[index] : null;

  const close = useCallback(() => setLeaving(true), []);
  const go = useCallback(
    (d: number) => {
      if (index === null || !items.length) return;
      setZoom(null);
      onIndex((index + d + items.length) % items.length);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => (setLeaving(false), setZoom(null), onIndex(null), back.current?.focus?.()), 180);
    return () => window.clearTimeout(t);
  }, [leaving, onIndex]);

  useEffect(() => {
    if (!open) return;
    back.current ??= document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector(".dialog-root")) return;
      if (e.key === "Tab") {
        const els = [...(root.current?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)") ?? [])];
        if (!els.length) return;
        const [first, last] = [els[0], els[els.length - 1]];
        const inside = root.current!.contains(document.activeElement);
        if (e.shiftKey && (!inside || document.activeElement === first)) (e.preventDefault(), last.focus());
        else if (!e.shiftKey && (!inside || document.activeElement === last)) (e.preventDefault(), first.focus());
      } else if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, go]);

  useEffect(() => {
    if (!open) back.current = null;
  }, [open]);

  if (!item) return null;

  const toggleZoom = (e: React.MouseEvent<HTMLImageElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom((z) => (z ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }));
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const up = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || zoom) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
  };

  return createPortal(
    <div ref={root} className="lightbox" role="dialog" aria-modal="true" aria-label={`Photo ${index! + 1} of ${items.length}`} data-leaving={leaving ? "" : undefined}>
      <div className="lightbox__scrim" onClick={close} />
      <header className="lightbox__bar">
        <div className="lightbox__info">
          <b className="truncate">{item.title}</b>
          <span>
            {items.length > 1 && `${index! + 1} of ${items.length}`}
            {items.length > 1 && item.meta && " · "}
            {item.meta}
          </span>
        </div>
        <span className="spacer" />
        {actions?.(item)}
        <a className="lightbox__btn" href={item.src} download aria-label="Download photo">
          <IconDownload className="ti" size={18} aria-hidden />
        </a>
        <button ref={closeBtn} type="button" className="lightbox__btn" onClick={close} aria-label="Close">
          <IconX className="ti" size={18} aria-hidden />
        </button>
      </header>
      <div className="lightbox__stage" onClick={(e) => e.target === e.currentTarget && close()} onPointerDown={down} onPointerUp={up}>
        {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
        <img
          key={item.id}
          className="lightbox__img"
          src={item.src}
          alt={item.title}
          data-zoom={zoom ? "" : undefined}
          style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          onClick={toggleZoom}
          draggable={false}
        />
      </div>
      {items.length > 1 && (
        <>
          <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => go(-1)} aria-label="Previous photo">
            <IconChevronLeft className="ti" size={20} aria-hidden />
          </button>
          <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => go(1)} aria-label="Next photo">
            <IconChevronRight className="ti" size={20} aria-hidden />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
