"use client";

import { useEffect, useRef } from "react";
import { PaceLogo } from "@/components/brand/pace-logo";
import { clamp } from "@/lib/format";

/* The footer lifts away at the very bottom to reveal the logo underneath. */
export function FooterReveal() {
  const reveal = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = reveal.current;
    const foot = document.querySelector<HTMLElement>(".lfoot");
    if (!el || !foot) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const gap = window.innerHeight - foot.getBoundingClientRect().bottom;
      el.classList.toggle("on", gap > -4);
      el.style.setProperty("--r", String(clamp(gap / Math.max(1, el.offsetHeight))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <div className="reveal-spacer" aria-hidden />
      <div className="logo-reveal" ref={reveal} aria-hidden>
        <div className="logo-reveal__inner">
          <PaceLogo title="" />
        </div>
      </div>
    </>
  );
}
