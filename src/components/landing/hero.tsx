"use client";

import { IconArrowRight, IconCalendar, IconCameraFilled, IconCircleCheckFilled } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { clamp } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion/spring";
import { Blueprint } from "./blueprint";
import { HeroPhone } from "./hero-phone";

export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = hero.current, b = bg.current, s = stage.current, i = inner.current;
    if (!h || !b || !s || !i || prefersReducedMotion()) return;
    let raf = 0;
    let px = 0, py = 0, mx = 0, my = 0;
    const paint = () => {
      raf = 0;
      b.style.setProperty("--mx", `${mx}px`);
      b.style.setProperty("--my", `${my}px`);
      s.style.setProperty("--px", px.toFixed(3));
      s.style.setProperty("--py", py.toFixed(3));
      i.style.setProperty("--h", String(clamp(window.scrollY / (window.innerHeight * 0.8))));
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const fine = window.matchMedia("(pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      const r = h.getBoundingClientRect(), sr = s.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      px = clamp((e.clientX - (sr.left + sr.width / 2)) / (sr.width / 2), -1, 1);
      py = clamp((e.clientY - (sr.top + sr.height / 2)) / (sr.height / 2), -1, 1);
      kick();
    };
    const onLeave = () => {
      px = py = 0;
      kick();
    };
    if (fine) {
      h.addEventListener("pointermove", onMove);
      h.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("scroll", kick, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      h.removeEventListener("pointermove", onMove);
      h.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", kick);
    };
  }, []);

  return (
    <section className="hero2" id="top" ref={hero}>
      <div className="hero2__bg" ref={bg} aria-hidden>
        <Blueprint />
      </div>
      <div className="hero__inner" ref={inner}>
        <div className="wrap hero2__grid">
          <div>
            <h1 className="rise">
              The shared project record for <em>renovation contractors.</em>
            </h1>
            <p className="lead rise" style={{ "--i": 1 } as React.CSSProperties}>
              Quote, track progress, approve changes and bill, all in one link your client opens without an account.
            </p>
            <div className="hero__cta rise" style={{ "--i": 2 } as React.CSSProperties}>
              <Link className="squish btn-lg" href="/pricing">
                Get started
                <IconArrowRight className="ti" size={16} aria-hidden />
              </Link>
              <Link className="btn btn--outline btn-lg" href="/demo">
                <IconCalendar className="ti" size={16} aria-hidden />
                Book a demo
              </Link>
            </div>
          </div>
          <div className="stage rise" style={{ "--i": 2 } as React.CSSProperties} ref={stage}>
            <div className="chip glass" style={{ "--z": -22, "--t": "6s", left: "-10%", top: "30%" } as React.CSSProperties}>
              <div>
                <span className="chip__ico">
                  <IconCircleCheckFilled className="ti" size={16} aria-hidden />
                </span>
                <div>
                  <b>Quote approved</b>
                  <span className="t-caption muted">Oct 16 · $37,359</span>
                </div>
              </div>
            </div>
            <div className="chip glass" style={{ "--z": 26, "--t": "7s", right: "-4%", top: "24%" } as React.CSSProperties}>
              <div>
                <span className="chip__ico">
                  <IconCameraFilled className="ti" size={16} aria-hidden />
                </span>
                <div>
                  <b>3 photos posted</b>
                  <span className="t-caption muted">Drywall, basement</span>
                </div>
              </div>
            </div>
            <HeroPhone />
          </div>
        </div>
      </div>
    </section>
  );
}
