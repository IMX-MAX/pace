"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAnchor } from "./use-anchor";

const subscribe = () => () => {};

/** Open state, refs and fixed position for a popover portaled to body. Closes on outside press and Escape. */
export function usePopover(width: number) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const pos = useAnchor(trigger, open, width);
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!trigger.current?.contains(t) && !menu.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return { open, setOpen, trigger, menu, pos, mounted };
}

/** Focus an element inside the popover once it has rendered. */
export function useFocusInside(menu: React.RefObject<HTMLElement | null>, open: boolean, selector: string) {
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>(selector)?.focus());
    return () => cancelAnimationFrame(raf);
  }, [menu, open, selector]);
}
