"use client";

import { IconCheck, IconCircleCheckFilled } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useCountTo } from "@/hooks/use-count-to";
import { useTimers } from "@/hooks/use-timers";
import { prefersReducedMotion } from "@/lib/motion/spring";

type Burst = { id: number; x: number; y: number; bx: number; by: number };

/* The client's view: tap Approve and the agreed total moves on both sides. */
export function HeroPhone() {
  const [approved, setApproved] = useState(false);
  const [toastOn, setToastOn] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const screen = useRef<HTMLDivElement>(null);
  const total = useCountTo<HTMLSpanElement>(approved ? 40449 : 40029);
  const { later } = useTimers();

  function approve(e: React.MouseEvent<HTMLButtonElement>) {
    if (approved) return;
    setApproved(true);
    setToastOn(true);
    later(() => setToastOn(false), 2600);
    const host = screen.current;
    if (!host || prefersReducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect(), h = host.getBoundingClientRect();
    const x = r.left - h.left + r.width / 2 - 4, y = r.top - h.top + r.height / 2 - 4;
    setBursts(
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2, dist = 36 + (i % 3) * 14;
        return { id: i, x, y, bx: Math.cos(a) * dist, by: Math.sin(a) * dist };
      }),
    );
  }

  return (
    <div className="phone">
      <div className="phone__screen" ref={screen}>
        <span className="phone__notch" />
        <div className="phone__bar">
          <span className="client__mark" style={{ width: 24, height: 24, borderRadius: 8, fontSize: 10 }}>
            NR
          </span>
          <div>
            <div className="t-ui" style={{ fontSize: 12.5 }}>Northline Renovations</div>
            <div className="t-caption muted" style={{ fontSize: 11 }}>for Maria Alvarez</div>
          </div>
        </div>
        <div className="phone__body">
          <div className="card" style={{ padding: 12 }}>
            <div className="t-caption muted">Kitchen + basement</div>
            <div className="t-ui" style={{ margin: "4px 0 8px" }}>Drywall is going up this week.</div>
            <div className="meter meter--primary">
              <span style={{ width: "46%" }} />
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              <span className="t-caption">46% complete</span>
              <span className="spacer" />
              <span className="t-caption muted">Next: cabinets</span>
            </div>
          </div>
          <div className="card change" style={{ padding: 12, gap: 10 }}>
            <div className="row">
              <span className="mono t-caption muted">CO-3</span>
              <span className={`badge ${approved ? "badge--good" : "badge--wait"}`}>{approved ? "Approved" : "Needs your OK"}</span>
            </div>
            <div className="t-ui">Two extra outlets on the island</div>
            <div className="change__facts" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="stat"><b className="num">+$420</b><span>price</span></div>
              <div className="stat"><b>+1 day</b><span>schedule</span></div>
            </div>
            <button type="button" className="squish" style={{ justifyContent: "center" }} disabled={approved} onClick={approve}>
              <IconCheck className="ti" size={16} aria-hidden />
              {approved ? "Approved just now" : "Approve +$420"}
            </button>
          </div>
          <div className="card ledger" style={{ padding: 12, gap: 7 }}>
            <div className="ledger__row"><span>Original quote</span><b>$37,359</b></div>
            <div className="ledger__row ledger__row--sub" style={{ paddingLeft: 0 }}><span className="mono">CO-1</span><span>Quartz counters</span><b>+$2,850</b></div>
            <div className="ledger__row ledger__row--sub" style={{ paddingLeft: 0 }}><span className="mono">CO-2</span><span>Keep pantry door</span><b>−$180</b></div>
            <div className="ledger__row ledger__row--sub" style={{ paddingLeft: 0 }} hidden={!approved}><span className="mono">CO-3</span><span>Island outlets</span><b>+$420</b></div>
            <div className="ledger__total" style={{ paddingTop: 8 }}>
              <span className="t-ui">Agreed total</span>
              <span className="t-heading num" style={{ marginLeft: "auto" }} ref={total}>$40,029</span>
            </div>
          </div>
        </div>
        <div className={`phone__toast${toastOn ? " on" : ""}`} role="status">
          <IconCircleCheckFilled className="ti" size={16} aria-hidden />
          <span>Approved. Sam has been notified.</span>
        </div>
        {bursts.map((b) => (
          <span
            key={b.id}
            className="burst"
            style={{ left: b.x, top: b.y, "--bx": `${b.bx}px`, "--by": `${b.by}px` } as React.CSSProperties}
            onAnimationEnd={() => setBursts((list) => list.filter((x) => x.id !== b.id))}
          />
        ))}
      </div>
    </div>
  );
}
