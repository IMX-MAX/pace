"use client";

import { useCallback, useEffect, useRef } from "react";

/* setTimeout that is always cleared on unmount (long-session hygiene). */
export function useTimers() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);

  const clearAll = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  useEffect(() => clearAll, [clearAll]);

  return { later, clearAll };
}
