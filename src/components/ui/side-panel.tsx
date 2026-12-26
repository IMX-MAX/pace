"use client";

import { InfoTip } from "@/components/ui/info-tip";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@/lib/icons";

type SidePanelProps = { open: boolean; onClose: () => void; title: string; sub?: ReactNode; info?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number };

/** Full-height panel that flies in from the right. Keeps content mounted through its exit animation. */
export function SidePanel({ open, onClose, title, sub, info, children, footer, width = 480 }: SidePanelProps) {
  const [shown, setShown] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setShown(true);
      setLeaving(false);
    } else if (shown) setLeaving(true);
  }
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      back.current = document.activeElement as HTMLElement | null;
      return;
    }
    if (!leaving) return;
    const t = window.setTimeout(() => (setShown(false), setLeaving(false), back.current?.focus?.()), 220);
    return () => window.clearTimeout(t);
  }, [open, leaving]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("input, textarea, [data-autofocus], button:not(.side-panel__close)")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".menu, .dialog-root")) onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!shown) return null;
  return createPortal(
    <div className="side-panel-root" data-leaving={leaving ? "" : undefined}>
      <div className="side-panel__scrim" onClick={onClose} />
      <div ref={panel} className="side-panel" role="dialog" aria-modal="true" aria-label={title} style={{ width: `min(${width}px, 100vw)` }}>
        <header className="side-panel__head">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="with-tip">
              <h2 className="t-heading" style={{ margin: 0 }}>{title}</h2>
              {info && <InfoTip>{info}</InfoTip>}
            </div>
            {sub && <div className="t-caption muted">{sub}</div>}
          </div>
          <button type="button" className="icon-btn side-panel__close" onClick={onClose} aria-label="Close">
            <IconX className="ti" size={16} aria-hidden />
          </button>
        </header>
        <div className="side-panel__body">{children}</div>
        {footer && <footer className="side-panel__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
