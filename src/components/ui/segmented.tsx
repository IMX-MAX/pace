"use client";

import { useLayoutEffect, useRef } from "react";
import { Spring } from "@/lib/motion/spring";

type Option<T extends string> = { value: T; label: string };

type SegmentedProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
};

/* The thumb rides a spring, so rapid clicks re-target from wherever it is. */
export function Segmented<T extends string>({ options, value, onChange, label, className = "" }: SegmentedProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const springs = useRef<{ x: Spring; w: Spring } | null>(null);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const el = thumb.current;
    if (!el) return;
    const x = new Spring(0, { stiffness: 560, damping: 40, mass: 1, onUpdate: (v) => (el.style.transform = `translateX(${v}px)`) });
    const w = new Spring(0, { stiffness: 560, damping: 40, mass: 1, onUpdate: (v) => (el.style.width = `${v}px`) });
    springs.current = { x, w };
    return () => {
      x.stop();
      w.stop();
      springs.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const sync = (animate: boolean) => {
      const on = root.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
      const s = springs.current;
      if (!on || !s) return;
      if (animate) {
        s.x.to(on.offsetLeft);
        s.w.to(on.offsetWidth);
      } else {
        s.x.set(on.offsetLeft);
        s.w.set(on.offsetWidth);
      }
    };
    const first = !placed.current;
    sync(!first);
    placed.current = true;
    // Only the first placement waits for fonts; re-syncing later would snap the thumb mid-spring.
    if (!first) return;
    let alive = true;
    document.fonts?.ready.then(() => alive && sync(false));
    return () => {
      alive = false;
    };
  }, [value]);

  return (
    <div ref={root} className={`segmented ${className}`} role="group" aria-label={label}>
      <span ref={thumb} className="segmented__thumb" aria-hidden />
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
