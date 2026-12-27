"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const FAST = 6_000;
const SLOW = 30_000;
const IDLE_AFTER = 2 * 60_000;

/**
 * Keeps an open page current: polls a version string and refreshes server data when it changes.
 * Pauses while the tab is hidden, slows down when nobody has touched the page for a while, and checks straight away when they come back.
 */
export function LiveRefresh({ channel }: { channel: string }) {
  const router = useRouter();
  const path = usePathname();
  const project = path.match(/^\/app\/projects\/([0-9a-f-]{36})/i)?.[1];
  const query = `c=${channel}${project ? `&project=${project}` : ""}`;

  useEffect(() => {
    let last: string | null = null;
    let timer = 0;
    let stopped = false;
    let touched = Date.now();
    const ctrl = new AbortController();
    const idle = () => Date.now() - touched > IDLE_AFTER;
    async function tick() {
      if (stopped || document.hidden) return;
      try {
        const res = await fetch(`/api/live?${query}`, { cache: "no-store", signal: ctrl.signal });
        if (res.ok) {
          const { v } = (await res.json()) as { v: string };
          if (last !== null && v !== last) router.refresh();
          last = v;
        }
      } catch {
        /* offline or aborted; try again next tick */
      }
      window.clearTimeout(timer);
      if (!stopped) timer = window.setTimeout(tick, idle() ? SLOW : FAST);
    }
    const now = () => {
      window.clearTimeout(timer);
      void tick();
    };
    const onVisible = () => {
      if (document.hidden) return;
      touched = Date.now();
      now();
    };
    const onTouch = () => {
      const wasIdle = idle();
      touched = Date.now();
      if (wasIdle) now();
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    const signals = ["pointerdown", "pointermove", "keydown", "wheel"] as const;
    for (const s of signals) window.addEventListener(s, onTouch, { passive: true });
    return () => {
      stopped = true;
      ctrl.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      for (const s of signals) window.removeEventListener(s, onTouch);
    };
  }, [query, router]);

  return null;
}
