"use client";

import { type CSSProperties, type RefObject, useLayoutEffect, useState } from "react";

/** Fixed-position coordinates for a menu under its trigger, so scrolling panels can't clip it. */
export function useAnchor(trigger: RefObject<HTMLElement | null>, open: boolean, width: number): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = trigger.current?.getBoundingClientRect();
      if (!r) return;
      const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
      const below = window.innerHeight - r.bottom;
      const above = below < 320 && r.top > below;
      const maxHeight = Math.max(160, (above ? r.top : below) - 18);
      setStyle(
        above
          ? { position: "fixed", bottom: window.innerHeight - r.top + 6, left, maxHeight, overflowY: "auto", transformOrigin: "bottom left" }
          : { position: "fixed", top: r.bottom + 6, left, maxHeight, overflowY: "auto" },
      );
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, trigger, width]);
  return style;
}
