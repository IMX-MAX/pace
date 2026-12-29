"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const FAST = 6_000;
const SLOW = 30_000;
const IDLE_AFTER = 2 * 60_000;
const ASLEEP_AFTER = 30 * 60_000;

/**
 * Keeps an open page current: polls a version string and refreshes server data when it changes.
 * Pauses while the tab is hidden, slows down and then stops when nobody has touched the page for a while, and checks straight away when they come back.
 */
export function LiveRefresh({ channel, version }: { channel: string; version: string }) {
  const router = useRouter();
  // What this page was drawn from. Something saved while it was loading shows up as a difference on the first check.
  const drawn = useRef(version);
  useEffect(() => {
    drawn.current = version;
  }, [version]);

  useEffect(() => {
    let timer = 0;
    let stopped = false;
    let touched = Date.now();
    const ctrl = new AbortController();
    const idle = () => Date.now() - touched > IDLE_AFTER;
    async function tick() {
      if (stopped || document.hidden) return;
      try {
        const res = await fetch(`/api/live?c=${channel}`, { cache: "no-store", signal: ctrl.signal });
        if (res.ok) {
          const { v } = (await res.json()) as { v: string };
          if (v !== drawn.current) router.refresh();
          drawn.current = v;
        } else if (res.status === 401 || res.status === 404) {
          // Signed out, or this page has been open for days. Loading it again gives it a new channel or sends them to sign in.
          stopped = true;
          router.refresh();
        }
      } catch {
        /* offline or aborted; try again next tick */
      }
      window.clearTimeout(timer);
      if (!stopped && Date.now() - touched < ASLEEP_AFTER) timer = window.setTimeout(tick, idle() ? SLOW : FAST);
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
  }, [channel, router]);

  return null;
}
