"use client";

import { IconArrowsHorizontal, IconCheck } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { approvedChanges, quoteSectionsDemo } from "@/content/landing";
import { useInView } from "@/hooks/use-in-view";
import { clamp, money } from "@/lib/format";
import { prefersReducedMotion, Spring } from "@/lib/motion/spring";

const base = quoteSectionsDemo.reduce((a, [, v]) => a + v, 0);
const final = base + approvedChanges.reduce((a, c) => a + c.amount, 0);

function Row({ a, b, c, x }: { a: React.ReactNode; b: React.ReactNode; c: React.ReactNode; x?: boolean }) {
  return (
    <div className={`cmp__row${x ? " cmp__row--x" : ""}`}>
      <span className="truncate">{a}</span>
      <span>{b}</span>
      <span>{c}</span>
    </div>
  );
}

/* Drag (or use arrow keys) from the original quote to the final bill. */
export function BillCompare() {
  const cmp = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(78);
  const [dragging, setDragging] = useState(false);
  const spring = useRef<Spring | null>(null);
  const seen = useInView(cmp, { threshold: 0.6 });

  const set = (v: number) => setX(clamp(v, 0, 100));

  useEffect(() => {
    if (!seen) return;
    const s = new Spring(78, { stiffness: 120, damping: 14, mass: 1, onUpdate: (v) => setX(clamp(v, 0, 100)) });
    spring.current = s;
    s.to(prefersReducedMotion() ? 50 : 42);
    return () => s.stop();
  }, [seen]);

  const fromEvent = (e: React.PointerEvent) => {
    const b = cmp.current?.getBoundingClientRect();
    if (b) set(((e.clientX - b.left) / b.width) * 100);
  };

  return (
    <div
      ref={cmp}
      className={`cmp${dragging ? " dragging" : ""}`}
      data-reveal
      style={{ "--x": `${x}%` } as React.CSSProperties}
      onPointerDown={(e) => {
        spring.current?.stop();
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        fromEvent(e);
      }}
      onPointerMove={(e) => dragging && fromEvent(e)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <div className="cmp__layer">
        <div className="cmp__title" style={{ justifyContent: "flex-end" }}>
          <span className="t-caption muted">INV-1187 · Dec 19</span>
          <span className="t-heading">Final bill</span>
        </div>
        {quoteSectionsDemo.map(([n, v], i) => (
          <Row key={n} a={n} b={<span className="source">Quote §{i + 1}</span>} c={money(v)} />
        ))}
        {approvedChanges.map((c) => (
          <Row key={c.id} a={c.title} b={<span className="source">{c.id} · {c.approvedOn}</span>} c={money(c.amount, true)} />
        ))}
        <div className="cmp__sum">
          <span className="badge badge--good">
            <IconCheck className="ti" size={16} aria-hidden />
            Matches agreed total
          </span>
          <span className="t-metric">{money(final)}</span>
        </div>
      </div>
      <div className="cmp__layer cmp__layer--top">
        <div className="cmp__title">
          <span className="t-heading">Original quote</span>
          <span className="t-caption muted">approved Oct 16</span>
        </div>
        {quoteSectionsDemo.map(([n, v], i) => (
          <Row key={n} a={n} b={<span className="source">Quote §{i + 1}</span>} c={money(v)} />
        ))}
        {approvedChanges.map((c) => (
          <Row key={c.id} a={c.title} b={<span className="t-caption muted">Not in quote</span>} c="—" x />
        ))}
        <div className="cmp__sum">
          <span className="t-ui">Quote total</span>
          <span className="t-metric">{money(base)}</span>
        </div>
      </div>
      <div
        className="cmp__handle"
        role="slider"
        tabIndex={0}
        aria-label="Compare original quote and final bill"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(x)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 20 : 5;
          const map: Record<string, number> = { ArrowLeft: x - step, ArrowRight: x + step, Home: 0, End: 100 };
          if (e.key in map) {
            e.preventDefault();
            spring.current?.stop();
            set(map[e.key]);
          }
        }}
      >
        <span className="cmp__knob">
          <IconArrowsHorizontal className="ti" size={16} aria-hidden />
        </span>
      </div>
    </div>
  );
}
