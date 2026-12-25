"use client";

import { IconCheck } from "@/lib/icons";
import { useRef, useState } from "react";
import { useCountTo } from "@/hooks/use-count-to";
import { useTimers } from "@/hooks/use-timers";

function StatusIcons() {
  return (
    <span className="device__sys" aria-hidden>
      <svg viewBox="0 0 18 12" width="17" height="11">
        <rect x="0" y="8" width="3" height="4" rx="0.6" />
        <rect x="4.5" y="5.5" width="3" height="6.5" rx="0.6" />
        <rect x="9" y="3" width="3" height="9" rx="0.6" />
        <rect x="13.5" y="0.5" width="3" height="11.5" rx="0.6" />
      </svg>
      <svg viewBox="0 0 16 12" width="15" height="11">
        <path d="M8 10.4a1.15 1.15 0 1 0 0-2.3 1.15 1.15 0 0 0 0 2.3Z" />
        <path d="M4.2 7.1a5.2 5.2 0 0 1 7.6 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M1.6 4.4a8.6 8.6 0 0 1 12.8 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 26 12" width="24" height="11">
        <rect x="0.6" y="0.6" width="21" height="10.8" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="2.2" y="2.2" width="15.2" height="7.6" rx="1.4" />
        <rect x="22.4" y="3.6" width="2.2" height="4.8" rx="0.8" />
      </svg>
    </span>
  );
}

/* The client's view: tap Approve and the agreed total moves on both sides. */
export function HeroPhone() {
  const [approved, setApproved] = useState(false);
  const [toastOn, setToastOn] = useState(false);
  const screen = useRef<HTMLDivElement>(null);
  const total = useCountTo<HTMLSpanElement>(approved ? 40449 : 40029);
  const { later } = useTimers();

  function approve() {
    if (approved) return;
    setApproved(true);
    setToastOn(true);
    later(() => setToastOn(false), 2600);
  }

  return (
    <div className="device">
      <span className="device__key device__key--silent" aria-hidden />
      <span className="device__key device__key--vol-up" aria-hidden />
      <span className="device__key device__key--vol-down" aria-hidden />
      <span className="device__key device__key--power" aria-hidden />
      <div className="device__shell">
        <div className="device__bezel">
          <div className="device__screen" ref={screen}>
            <div className="device__status">
              <span>9:41</span>
              <span className="device__island" aria-hidden>
                <i />
              </span>
              <StatusIcons />
            </div>
            <div className="device__bar">
              <span className="device__mark">NR</span>
              <div>
                <div className="device__who">Northline Renovations</div>
                <div className="device__for">Kitchen + basement · Maria Alvarez</div>
              </div>
            </div>
            <div className="device__body">
              <article className="device__card">
                <p className="kicker">Progress / 46%</p>
                <h2>Drywall is going up this week.</h2>
                <div className="device__meter" aria-hidden>
                  <span style={{ width: "46%" }} />
                </div>
                <div className="device__meta">
                  <span>Next: cabinets</span>
                  <span>Dec 8</span>
                </div>
              </article>
              <article className="device__card">
                <div className="device__meta">
                  <span className="kicker">Change / 003</span>
                  <span className={`device__flag${approved ? " is-done" : ""}`}>
                    <i />
                    {approved ? "Approved" : "Review requested"}
                  </span>
                </div>
                <h2>Two extra outlets on the island</h2>
                <div className="device__facts">
                  <div>
                    <span>Added cost</span>
                    <b>+$420</b>
                  </div>
                  <div>
                    <span>Schedule</span>
                    <b>+1 day</b>
                  </div>
                </div>
                <button type="button" className="btn-signal device__approve" disabled={approved} onClick={approve}>
                  <IconCheck className="ti" size={16} aria-hidden />
                  {approved ? "Approved just now" : "Approve +$420"}
                </button>
              </article>
              <article className="device__card device__ledger">
                <div><span>Original quote</span><b>$37,359</b></div>
                <div><span>CO-1 · Quartz counters</span><b>+$2,850</b></div>
                <div><span>CO-2 · Keep pantry door</span><b>−$180</b></div>
                <div hidden={!approved}><span>CO-3 · Island outlets</span><b>+$420</b></div>
                <div className="device__total">
                  <span>Agreed total</span>
                  <b ref={total}>$40,029</b>
                </div>
              </article>
            </div>
            <div className={`device__toast${toastOn ? " on" : ""}`} role="status" aria-hidden={!toastOn}>
              Change 003 approved. We added $420 to the job total.
            </div>
            <span className="device__home" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
