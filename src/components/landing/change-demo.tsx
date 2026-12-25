"use client";

import { IconRefresh } from "@/lib/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCountTo } from "@/hooks/use-count-to";
import { useInView } from "@/hooks/use-in-view";
import { useTimers } from "@/hooks/use-timers";
import { useToast } from "@/components/ui/toast";
import { clockTime, money } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion/spring";
import { ChangeHistory, type HistoryRow } from "./change-history";

const FIELDS = ["Two extra outlets on the island", "+$420", "+1 day"];
const BASE: HistoryRow[] = [
  { id: "CO-2", title: "Keep existing pantry door", when: "Sent Nov 20 · approved Nov 20", amount: -180, status: "approved" },
  { id: "CO-1", title: "Upgrade counters to quartz", when: "Sent Nov 14 · approved Nov 15", amount: 2850, status: "approved" },
];

type Stage = "typing" | "ready" | "sent" | "deciding" | "approved" | "declined";

/* Sam's change types itself in, you send it, then approve it as Maria. */
export function ChangeDemo() {
  const host = useRef<HTMLDivElement>(null);
  const inView = useInView(host, { threshold: 0.4 });
  const { later, clearAll } = useTimers();
  const toast = useToast();
  const [typed, setTyped] = useState(["", "", ""]);
  const [caret, setCaret] = useState(-1);
  const [stage, setStage] = useState<Stage>("typing");
  const [rows, setRows] = useState(BASE);
  const [decidedAt, setDecidedAt] = useState("");
  const agreed = useCountTo<HTMLSpanElement>(stage === "approved" ? 40449 : 40029, {
    format: (v) => (stage === "approved" ? `Agreed total ${money(v)} · approved ${decidedAt}` : `Agreed total ${money(v)}`),
  });

  const type = useCallback(() => {
    clearAll();
    if (prefersReducedMotion()) {
      setTyped(FIELDS);
      setStage("ready");
      return;
    }
    const step = (field: number, n: number) => {
      if (field >= FIELDS.length) {
        setCaret(-1);
        setStage("ready");
        return;
      }
      setCaret(field);
      setTyped((t) => t.map((v, i) => (i === field ? FIELDS[field].slice(0, n) : v)));
      if (n < FIELDS[field].length) later(() => step(field, n + 1), 34);
      else later(() => step(field + 1, 1), 220);
    };
    step(0, 1);
  }, [clearAll, later]);

  useEffect(() => {
    if (inView) later(type, 0);
  }, [inView, type, later]);

  function replay() {
    setTyped(["", "", ""]);
    setStage("typing");
    setRows(BASE);
    type();
  }

  function send() {
    const at = clockTime();
    setStage("sent");
    setRows([{ id: "CO-3", title: FIELDS[0], when: `Sent ${at}`, amount: 420, status: "pending" }, ...BASE]);
    later(() => setStage("deciding"), prefersReducedMotion() ? 0 : 850);
  }

  function decide(approved: boolean) {
    const at = clockTime();
    setDecidedAt(at);
    setStage(approved ? "approved" : "declined");
    setRows((r) => [
      { ...r[0], when: `${r[0].when} · ${approved ? "approved" : "declined"} ${at}`, status: approved ? "approved" : "declined" },
      ...r.slice(1),
    ]);
    if (approved) toast("Change 003 approved. We added $420 to the job total.");
  }

  const live = stage === "deciding" || stage === "approved" || stage === "declined";
  const status =
    stage === "approved" ? "Approved"
    : stage === "declined" ? "Declined"
    : stage === "deciding" ? "Review requested"
    : "Waiting";

  return (
    <div className="change-record" ref={host}>
      <div className="record record--app" data-reveal>
        <aside className="record__rail">
          <span className="record__rail-mark">Pace</span>
          <p className="kicker">18 Palmer Ave</p>
          <nav aria-label="Sample project record">
            <span>Project record</span>
            <span>Quotes</span>
            <span className="is-current">Changes</span>
            <span>Photos</span>
            <span>Receipts</span>
          </nav>
        </aside>
        <div className="record__main">
          <div className="record__bar record__bar--plain">
            <span>Change order / 003</span>
            <span className={`record__status${stage === "approved" ? " is-done" : ""}`}><i />{status}</span>
          </div>
          <div className="change-record__compose">
            <p className="kicker">Sam · Northline Renovations</p>
            <span className="typed" style={{ "--caret": caret === 0 ? 1 : 0 } as React.CSSProperties}>{typed[0] || " "}</span>
            <div className="change-record__pair">
              <span className="typed" style={{ "--caret": caret === 1 ? 1 : 0 } as React.CSSProperties}>{typed[1] || " "}</span>
              <span className="typed" style={{ "--caret": caret === 2 ? 1 : 0 } as React.CSSProperties}>{typed[2] || " "}</span>
            </div>
            <div className="change-record__send">
              {stage === "declined" ? (
                <span className="t-caption muted">Declined. Total unchanged at $40,029</span>
              ) : (
                <span className="t-caption muted" ref={agreed}>Agreed total $40,029</span>
              )}
              <button
                type="button"
                className={stage === "ready" || stage === "typing" ? "btn-signal" : "btn-quiet"}
                disabled={stage !== "ready"}
                onClick={send}
              >
                {stage === "ready" || stage === "typing" ? "Send to Maria" : "Sent"}
              </button>
            </div>
          </div>
          <div className={`change-record__decide${live ? " is-live" : ""}`}>
            <h3>Two extra outlets on the island</h3>
            <p>Add two outlets above the counter before the backsplash goes in. Maria decides on her phone, with no account.</p>
            <div className="change-record__facts">
              <div>
                <span className="kicker">Added cost</span>
                <b>+$420</b>
              </div>
              <div>
                <span className="kicker">Schedule</span>
                <b>+1 day</b>
              </div>
              <div>
                <span className="kicker">New total</span>
                <b>$40,449</b>
              </div>
            </div>
            <div className="change-record__actions">
              <button
                type="button"
                className={stage === "approved" ? "btn-quiet" : "btn-signal"}
                disabled={stage !== "deciding"}
                onClick={() => decide(true)}
              >
                {stage === "approved" ? "Approved" : "Approve +$420"}
              </button>
              <button type="button" className="btn-quiet" disabled={stage !== "deciding"} onClick={() => decide(false)}>
                Decline
              </button>
            </div>
          </div>
        </div>
      </div>
      <ChangeHistory rows={rows} />
      <button type="button" className="btn-quiet change-record__replay" onClick={replay}>
        <IconRefresh className="ti" size={16} aria-hidden />
        Replay
      </button>
    </div>
  );
}
