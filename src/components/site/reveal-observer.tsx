"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Spring } from "@/lib/motion/spring";

/* One observer per page: cards rise in, headings reveal word by word, stats count up. */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const springs: Spring[] = [];
    let io: IntersectionObserver | undefined;
    let raf = 0;
    const count = (el: HTMLElement) => {
      const to = Number(el.dataset.count);
      const pre = el.dataset.prefix ?? "";
      const suf = el.dataset.suffix ?? "";
      const s = new Spring(0, { stiffness: 90, damping: 20, mass: 1, onUpdate: (v) => (el.textContent = `${pre}${Math.round(v)}${suf}`) });
      springs.push(s);
      s.to(to);
    };
    const start = () => {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("in");
            e.target.querySelectorAll<HTMLElement>("[data-count]").forEach(count);
            io?.unobserve(e.target);
          }
        },
        { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
      );
      document.querySelectorAll("[data-reveal], .words").forEach((el) => io?.observe(el));
    };
    /* Wait until streamed markup has hydrated. Adding `in` earlier races cacheComponents. */
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(start);
    });
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      springs.forEach((s) => s.stop());
    };
  }, [pathname]);

  return null;
}
