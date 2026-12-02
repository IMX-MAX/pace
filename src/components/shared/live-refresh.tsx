"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Keeps an open page current: polls a version string and refreshes server data when it changes.
 * Pauses while the tab is hidden and checks straight away when it comes back.
 */
export function LiveRefresh({ token, every = 4000 }: { token?: string; every?: number }) {
  const router = useRouter();
  const path = usePathname();
  const project = path.match(/^\/app\/projects\/([0-9a-f-]{36})/i)?.[1];
  const query = token ? `token=${token}` : project ? `project=${project}` : "";

  useEffect(() => {
    let last: string | null = null;
    let timer = 0;
    let stopped = false;
    const ctrl = new AbortController();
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
      if (!stopped) timer = window.setTimeout(tick, every);
    }
    const onVisible = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      void tick();
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      ctrl.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [query, every, router]);

  return null;
}
