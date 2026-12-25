"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { chapters, job } from "@/content/sample-job";
import { clamp } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion/spring";
import type { House as HouseType, HouseFrame } from "./art/house";
import { RecordSheet } from "./record-sheet";

/* The page's story, told on one pinned stage. Scrolling turns the finished house back into a plan, builds it,
   opens it for a change order and closes it at the bill, while the job record fills in beside it. All positions are in stage heights scrolled. */
const COVER = 0.55;
const STEP = 0.86;
const startOf = (chapter: number) => COVER + (chapter - 1) * STEP;

const chapterAt = (u: number) => (u < COVER ? 0 : Math.min(chapters.length, 1 + Math.floor((u - COVER) / STEP)));
const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* What each chapter points at on the house, in drawing cells. */
const callouts = [
  { on: [1], c: 58, r: 37, w: 30, h: 17, label: "Kitchen", note: "Quoted Oct 5" },
  { on: [2], c: 56, r: 38, w: 24, h: 13, label: "Six photos", note: "Added Nov 18" },
  { on: [3, 4], c: 58, r: 44.4, w: 7, h: 3.6, label: "Two outlets", note: "+$320 CAD" },
  { on: [5], c: 42, r: 43, w: 15, h: 18, label: "Front entry", note: "Final walkthrough" },
];

type Placement = Pick<HouseFrame, "x" | "y" | "cw" | "ch">;

/* Whole device pixels keep the characters crisp whenever the house is at rest. */
function cell(target: number) {
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.max(1, Math.round(target * dpr)) / dpr;
  return { cw, ch: Math.round(cw * 1.5 * dpr) / dpr };
}

function layout(w: number, h: number) {
  const phone = w < 900;
  const foot = phone ? 0 : 96;
  // Cover: the house runs off the left edge and leaves the sky to the headline.
  const big = cell(phone ? clamp(w / 118, 3, 6) : clamp(Math.min(w / 240, (h - 200) / 117), 4, 10));
  const cover: Placement = phone
    ? { ...big, x: Math.round(w * 0.5 - 84 * big.cw), y: Math.round(h * 0.52 - 42 * big.ch) }
    : { ...big, x: Math.round(w * 0.3 - 88 * big.cw), y: Math.round(h - foot - 78 * big.ch) };
  // Story: the whole house stands on the left, or on top on a phone.
  const small = cell(phone ? clamp(Math.min(w / 142, (h * 0.4) / 108), 1.8, 4) : clamp(Math.min((w * 0.6) / 145, (h - foot - 72) / 116), 3.5, 8));
  const story: Placement = phone
    ? { ...small, x: Math.round(w * 0.5 - 88 * small.cw), y: Math.round(64 + h * 0.2 - 44 * small.ch) }
    : { ...small, x: Math.round(w * 0.305 - 88 * small.cw), y: Math.round(72 + (h - foot - 72) / 2 - 43 * small.ch) };
  return { phone, cover, story };
}

export function JobStory() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useRef<(HTMLDivElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const sectionEl = section.current;
    const stageEl = stage.current;
    const canvasEl = canvas.current;
    if (!sectionEl || !stageEl || !canvasEl) return;
    const root = document.documentElement;
    const reduced = prefersReducedMotion();
    let house: HouseType | undefined;
    let alive = true;
    let raf = 0;
    let last = 0;
    let intro = reduced ? 1 : 0;
    let u = -1; // smoothed position
    let tone = 0; // 0 paper, 1 ink
    let place = layout(stageEl.clientWidth, stageEl.clientHeight);

    const measure = () => {
      place = layout(stageEl.clientWidth, stageEl.clientHeight);
      house?.resize(stageEl.clientWidth, stageEl.clientHeight);
      wake();
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const rect = sectionEl.getBoundingClientRect();
      const h = stageEl.clientHeight;
      if (!h) return;
      const target = clamp(-rect.top / h, 0, startOf(chapters.length + 1));
      const at = chapterAt(target);
      u = u < 0 || reduced ? target : u + (target - u) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - u) < 0.0008) u = target;

      setChapter(at);
      const dark = root.classList.contains("dark");
      const ink = target > startOf(3) - 0.06 && target < startOf(5) - 0.04;
      const wasInk = root.dataset.stage === "ink";
      if (ink !== wasInk) {
        if (ink) root.dataset.stage = "ink";
        else delete root.dataset.stage;
      }
      tone = reduced ? Number(ink) : clamp(tone + (ink ? dt : -dt) / 0.4);
      if (house && intro < 1) intro = Math.min(1, intro + dt / 1.1);

      const k = reduced ? Number(at > 0) : ramp(u, 0.08, COVER);
      const build = reduced ? Number(at !== 1) : u < startOf(2) ? 1 - ramp(u, 0.12, COVER + 0.12) : ramp(u, startOf(2) - 0.05, startOf(2) + 0.62);
      const lift = reduced ? Number(at === 3 || at === 4) : ramp(u, startOf(3) - 0.02, startOf(3) + 0.42) * (1 - ramp(u, startOf(5) - 0.12, startOf(5) + 0.32));
      stageEl.style.setProperty("--cover", String(1 - k));
      stageEl.style.setProperty("--done", String(clamp((u - COVER) / (STEP * chapters.length))));

      const { phone, cover, story } = place;
      const w = stageEl.clientWidth;
      const x = mix(cover.x, story.x, k);
      const cw = mix(cover.cw, story.cw, k);
      const ch = mix(cover.ch, story.ch, k);
      // Opening the house needs headroom for the roof.
      const y = mix(cover.y, story.y, k) + lift * ch * 4;
      const g = dark ? 242 : Math.round(mix(25, 252, tone));
      house?.draw({
        x,
        y,
        cw,
        ch,
        build,
        lift,
        intro,
        ink: `rgb(${g} ${g} ${dark ? 239 : Math.round(mix(24, 250, tone))})`,
        signal: "#ff391a",
        fade: phone ? undefined : { from: w * 0.52, to: w * 0.6, amount: k },
      });
      marks.current.forEach((el, i) => {
        const m = callouts[i];
        if (!el) return;
        el.style.transform = `translate(${x + m.c * cw}px, ${y + m.r * ch}px)`;
        el.style.width = `${m.w * cw}px`;
        el.style.height = `${m.h * ch}px`;
      });

      if (u !== target || intro < 1 || (ink ? tone < 1 : tone > 0)) wake();
    };
    const wake = () => {
      if (!raf && alive) raf = requestAnimationFrame(frame);
    };

    import("./art/house").then(({ House }) => {
      if (!alive) return;
      house = new House(canvasEl);
      measure();
      document.fonts?.load('12px "Pace Mono"').then(() => {
        house?.invalidate();
        wake();
      });
    });

    const resize = new ResizeObserver(measure);
    resize.observe(stageEl);
    const theme = new MutationObserver(wake);
    theme.observe(root, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", wake, { passive: true });
    wake();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      theme.disconnect();
      window.removeEventListener("scroll", wake);
      delete root.dataset.stage;
    };
  }, []);

  const goTo = useCallback((n: number) => {
    const el = section.current;
    const h = stage.current?.clientHeight;
    if (!el || !h) return;
    const top = el.getBoundingClientRect().top + window.scrollY + (startOf(n) + STEP * 0.55) * h;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);

  return (
    <section className="story" ref={section} aria-label="Follow one job from quote to final bill">
      <div className="story__stage" ref={stage} data-chapter={chapter}>
        <canvas ref={canvas} className="story__house" aria-hidden />

        {callouts.map((m, i) => (
          <div
            key={m.label}
            ref={(el) => {
              marks.current[i] = el;
            }}
            className="mark"
            data-on={m.on.includes(chapter) || undefined}
            aria-hidden
          >
            <span className="mark__label">
              <b>{m.label}</b>
              {m.on.includes(4) && chapter === 4 ? "Approved" : m.note}
            </span>
          </div>
        ))}

        <div className="cover" aria-hidden={chapter > 0 || undefined}>
          <h2>
            One kitchen, <br />
            start to finish.
          </h2>
          <p>
            {job.address}. Keep scrolling and watch its record fill in.
          </p>
        </div>

        <div className="telling">
          <div className="telling__copy">
            {chapters.map((c, i) => (
              <article key={c.id} data-on={chapter === i + 1 || undefined}>
                <p className="mono">
                  {c.label} <i>/</i> {c.date}
                </p>
                <h2>{c.title}</h2>
                <p>{c.body}</p>
              </article>
            ))}
          </div>
          <RecordSheet chapter={chapter} onApprove={() => goTo(4)} />
        </div>

        <nav className="steps" aria-label="Chapters">
          <span className="steps__line" aria-hidden />
          {chapters.map((c, i) => (
            <button key={c.id} type="button" onClick={() => goTo(i + 1)} aria-current={chapter === i + 1 ? "step" : undefined} data-past={chapter > i + 1 || undefined}>
              <span className="mono">{c.date}</span>
              <b>{c.label}</b>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
