"use client";

import { IconCircleCheckFilled, IconCircleDashed, IconCircleDot } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { buildPhases, buildShots } from "@/content/landing";
import { clamp } from "@/lib/format";
import { TradeIcon } from "./trade-icon";

type PhaseState = "done" | "active" | "next" | "todo";

const phaseIcon = {
  done: IconCircleCheckFilled,
  active: IconCircleDot,
  next: IconCircleDashed,
  todo: IconCircleDashed,
};

/* The section pins while you scroll; phases tick off and photos land. */
export function BuildScrub() {
  const section = useRef<HTMLElement>(null);
  const pct = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const mobile = window.matchMedia("(max-width: 960px)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const p = mobile.matches
        ? clamp((vh * 0.75 - r.top) / Math.max(1, r.height)) * 1.15
        : clamp(-r.top / Math.max(1, r.height - vh));
      const k = clamp(p);
      if (pct.current) pct.current.textContent = `${Math.round(k * 100)}%`;
      bar.current?.style.setProperty("--s", k.toFixed(4));
      setIdx(k >= 0.995 ? buildPhases.length : Math.min(buildPhases.length - 1, Math.floor(k * buildPhases.length)));
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, []);

  const complete = idx >= buildPhases.length;

  return (
    <section className="scrub" id="build" ref={section}>
      <div className="scrub__pin">
        <div className="wrap scrub__grid">
          <div>
            <span className="chapter__step">
              <i>2</i>The build
            </span>
            <h2 className="t-display scrub__title">Progress your client can actually see.</h2>
            <p className="scrub__lead">
              Keep scrolling to run the job. Phases tick off, photos land on the client link, and nobody has to call to ask
              what&apos;s next.
            </p>
            <div className="scrub__pct" ref={pct}>0%</div>
            <div className="scrub__bar">
              <span ref={bar} />
            </div>
            <div className="shots">
              {buildShots.map((s, n) => (
                <div key={s.caption} className={`shot${idx >= s.afterPhase ? " on" : ""}`} style={{ "--n": n } as React.CSSProperties}>
                  <div className="photo__img">
                    <TradeIcon name={s.icon} />
                  </div>
                  <div className="photo__cap">
                    {s.caption}
                    <span>{s.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: "8px 0" }}>
            <div className="panel__head">
              <h3>Kitchen + basement refresh</h3>
              <span className="spacer" />
              <span className={complete ? "badge badge--good" : "badge"}>{complete ? "Complete" : buildPhases[idx][0]}</span>
            </div>
            <div className="tl">
              {buildPhases.map(([name, date], i) => {
                const s: PhaseState = i < idx ? "done" : i === idx ? "active" : i === idx + 1 ? "next" : "todo";
                const Icon = phaseIcon[s];
                return (
                  <div key={name} className="tl__item" data-s={s}>
                    <span className="tl__dot">
                      <Icon className="ti" size={16} aria-hidden />
                    </span>
                    <span className="tl__name">
                      {name}
                      {s === "active" && <span className="badge" style={{ marginLeft: 6 }}>In progress</span>}
                      {s === "next" && <span className="badge badge--outline" style={{ marginLeft: 6 }}>Next</span>}
                    </span>
                    <span className="t-caption muted num">{date}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
