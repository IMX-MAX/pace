"use client";

import { useEffect, useRef } from "react";
import { money } from "@/lib/format";
import { Spring } from "@/lib/motion/spring";

/* Springs an element's text toward `value` without re-rendering per frame.
   Render the starting text yourself; the spring takes over from there. */
export function useCountTo<T extends HTMLElement>(
  value: number,
  { from, format = money }: { from?: number; format?: (v: number) => string } = {},
) {
  const ref = useRef<T>(null);
  const spring = useRef<Spring | null>(null);
  const formatRef = useRef(format);

  useEffect(() => {
    formatRef.current = format;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!spring.current) spring.current = new Spring(from ?? value, { stiffness: 170, damping: 26, mass: 1 });
    spring.current.onUpdate = (v) => (el.textContent = formatRef.current(v));
    spring.current.to(value);
  }, [value, from]);

  useEffect(() => () => spring.current?.stop(), []);

  return ref;
}
