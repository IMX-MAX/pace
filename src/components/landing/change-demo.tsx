"use client";

import { IconCheck, IconRefresh, IconSendFilled } from "@tabler/icons-react";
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
  const inView = useInView(host, { threshold: 0.5 });
  const { later, clearAll } = useTimers();
  const toast = useToast();
  const [typed, setTyped] = useState(["", "", ""]);
  const [caret, setCaret] = useState(-1);
  const [stage, setStage] = useState<Stage>("typing");
  const [rows, setRows] = useState(BASE);
  const [wire, setWire] = useState(0);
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
    setWire((w) => w + 1);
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
    if (approved) toast("Approved. The agreed total is now $40,449");
  }

  const live = stage === "deciding" || stage === "approved" || stage === "declined";
  const status =
    stage === "approved" ? ["badge badge--good", "Approved"]
    : stage === "declined" ? ["badge badge--outline", "Declined"]
    : stage === "deciding" ? ["badge badge--wait", "Needs approval"]
    : ["badge badge--outline", "Waiting"];

  return (
    <>
      <div className="co-demo" ref={host}>
        <div className="card" data-reveal>
          <div className="co-who">
            <span className="avatar">SO</span>
            <div>
              <div className="t-ui">Sam sends a change</div>
              <div className="t-caption muted">Northline Renovations</div>
            </div>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <span className="typed" style={{ "--caret": caret === 0 ? 1 : 0 } as React.CSSProperties}>{typed[0]}</span>
            <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
              <span className="typed" style={{ flex: 1, "--caret": caret === 1 ? 1 : 0 } as React.CSSProperties}>{typed[1]}</span>
              <span className="typed" style={{ flex: 1, "--caret": caret === 2 ? 1 : 0 } as React.CSSProperties}>{typed[2]}</span>
            </div>
          </div>
          <div className="row">
            {stage === "declined" ? (
              <span className="t-caption muted">Declined. Total unchanged at $40,029</span>
            ) : (
              <span className="t-caption muted" ref={agreed}>Agreed total $40,029</span>
            )}
            <span className="spacer" />
            <button type="button" className="btn btn--primary btn--sm" disabled={stage !== "ready"} onClick={send}>
              {stage === "ready" || stage === "typing" ? (
                <><IconSendFilled className="ti" size={16} aria-hidden />Send to Maria</>
              ) : (
                <><IconCheck className="ti" size={16} aria-hidden />Sent</>
              )}
            </button>
          </div>
        </div>
        <div key={wire} className={`wire${wire ? " go" : ""}`} aria-hidden>
          <i />
        </div>
        <div className="card" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
          <div className="co-who">
            <span className="avatar">MA</span>
            <div>
              <div className="t-ui">Maria decides</div>
              <div className="t-caption muted">On her phone, no account</div>
            </div>
            <span className="spacer" />
            <span className={status[0]}>{status[1]}</span>
          </div>
          <div className="stack co-body" data-live={live || undefined}>
            <div className="t-heading">Two extra outlets on the island</div>
            <div className="change__facts">
              <div className="stat"><b className="num">+$420</b><span>price difference</span></div>
              <div className="stat"><b className="num">$40,449</b><span>new agreed total</span></div>
              <div className="stat"><b>+1 day</b><span>finish date</span></div>
            </div>
            <div className="change__actions">
              <button type="button" className="btn btn--outline" disabled={stage !== "deciding"} onClick={() => decide(false)}>Decline</button>
              <button type="button" className="squish" disabled={stage !== "deciding"} onClick={() => decide(true)}>
                <IconCheck className="ti" size={16} aria-hidden />
                {stage === "approved" ? "Approved" : "Approve +$420"}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <ChangeHistory rows={rows} />
      </div>
      <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 10 }} onClick={replay}>
        <IconRefresh className="ti" size={16} aria-hidden />
        Replay
      </button>
    </>
  );
}
