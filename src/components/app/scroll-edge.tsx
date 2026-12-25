"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Marks the main area once its page has scrolled, so the top bar gets a backdrop to sit on. */
export function ScrollEdge() {
  const path = usePathname();
  useEffect(() => {
    const main = document.querySelector<HTMLElement>(".app .main");
    if (!main) return;
    const mark = (top: number) => main.toggleAttribute("data-scrolled", top > 4);
    mark(main.querySelector(".main__scroll")?.scrollTop ?? 0);
    // Scroll events don't bubble, so catch them on the way down.
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el.classList?.contains("main__scroll")) mark(el.scrollTop);
    };
    main.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => main.removeEventListener("scroll", onScroll, { capture: true });
  }, [path]);
  return null;
}
