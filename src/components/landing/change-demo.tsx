"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChangeCard } from "@/components/app/change-card";
import { History } from "@/components/app/history";
import { Ledger } from "@/components/app/ledger";
import { DecideButtons, LinkBar } from "@/components/preview/client-link";
import { approvedAt, changesFor, client, type Decision, totalsFor } from "@/components/preview/record";
import { useToast } from "@/components/ui/toast";
import { finalTotal, outletChange } from "@/content/sample-job";
import { useInView } from "@/hooks/use-in-view";
import { useTimers } from "@/hooks/use-timers";
import { money } from "@/lib/format";
import { IconRefresh } from "@/lib/icons";
import { prefersReducedMotion } from "@/lib/motion/spring";

const FIELDS = [outletChange.title, outletChange.detail, String(outletChange.amount)];
const EMPTY = ["", "", ""];

type Stage = "typing" | "ready" | Decision;

/* The app's "Send a change" form fills itself in. You send it, then answer it as the client. */
export function ChangeDemo() {
  const host = useRef<HTMLDivElement>(null);
  const inView = useInView(host, { threshold: 0.3 });
  const { later, clearAll } = useTimers();
  const toast = useToast();
  const [typed, setTyped] = useState(EMPTY);
  const [stage, setStage] = useState<Stage>("typing");

  const type = useCallback(() => {
    clearAll();
    if (prefersReducedMotion()) {
      setTyped(FIELDS);
      setStage("ready");
      return;
    }
    const step = (field: number, n: number) => {
      if (field >= FIELDS.length) return setStage("ready");
      setTyped((t) => t.map((v, i) => (i === field ? FIELDS[field].slice(0, n) : v)));
      if (n < FIELDS[field].length) later(() => step(field, n + 1), 30);
      else later(() => step(field + 1, 1), 200);
    };
    step(0, 1);
  }, [clearAll, later]);

  useEffect(() => {
    if (inView) later(type, 0);
  }, [inView, type, later]);

  function replay() {
    setTyped(EMPTY);
    setStage("typing");
    type();
  }

  function decide(d: Decision) {
    setStage(d);
    toast(d === "approved" ? `Approved. Your total is now ${money(finalTotal)}` : "Change declined. Your contractor has been told");
  }

  const sent = stage !== "typing" && stage !== "ready";
  const changes = sent ? changesFor(stage) : changesFor("pending").slice(0, 3);
  const totals = totalsFor(changes);
  const waiting = totals.pending[0];

  return (
    <div className="real demo" ref={host}>
      <div className="demo__pair">
        <div className="demo__form card">
          <h3>Send a change for approval</h3>
          <p>{client.first} sees the work, the price difference and the schedule effect before approving.</p>
          <div className="stack form-stack">
            <Filled label="What's changing" value={typed[0]} />
            <Filled label="Details" value={typed[1]} tall />
            <div className="field-row">
              <Filled label="Price difference ($)" value={typed[2]} />
              <Filled label="Schedule effect (days)" value="0" />
            </div>
            <div className="dialog__footer">
              <button type="button" className="btn btn--primary" disabled={stage !== "ready"} onClick={() => setStage("pending")}>
                {sent ? `CO-${outletChange.number} sent` : `Send to ${client.first}`}
              </button>
            </div>
          </div>
        </div>
        <div className="client-portal demo__link">
          <div className="client">
            <LinkBar />
            <div className="client__page">
              {waiting ? (
                <>
                  <div className="t-heading">Needs your decision</div>
                  <ChangeCard change={waiting} agreed={totals.agreed} actions={<DecideButtons onDecide={decide} />} />
                </>
              ) : null}
              <div className="card">
                <div className="panel__head">
                  <h3>Your total</h3>
                  <span className="spacer" />
                  <span className="t-caption muted">Final bill traces to this</span>
                </div>
                <Ledger totals={totals} approvedAt={approvedAt} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card demo__history">
        <div className="panel__head" style={{ paddingBottom: 4 }}>
          <h3>Change history</h3>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost btn--sm" onClick={replay}>
            <IconRefresh className="ti" size={14} aria-hidden />
            Replay
          </button>
        </div>
        <History changes={changes} />
      </div>
    </div>
  );
}

function Filled({ label, value, tall }: { label: string; value: string; tall?: boolean }) {
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <span className={`input demo__filled${tall ? " demo__filled--tall" : ""}`}>{value}</span>
    </div>
  );
}
