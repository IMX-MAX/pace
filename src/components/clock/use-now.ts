"use client";

import { useEffect, useState } from "react";

/** The time, ticking once a second while `on`. Null until the page is live, so the server and browser agree at first. */
export function useNow(on = true): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [on]);
  return now;
}
