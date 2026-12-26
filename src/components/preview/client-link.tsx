"use client";

import { ChangeCard } from "@/components/app/change-card";
import { History } from "@/components/app/history";
import { Ledger } from "@/components/app/ledger";
import { DitherScene } from "@/components/art/dither-scene";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { IconCheck, IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconMessageCircleFilled, IconX } from "@/lib/icons";
import { cents } from "@/lib/money";
import { approvedAt, changesFor, client, company, type Decision, phases, progress, project, sections, totalsFor } from "./record";

/* The page a client opens from their link, drawn with the same components as src/components/portal. */

export function LinkBar() {
  return (
    <div className="client__bar">
      <span className="client__mark">{company.initials}</span>
      <div style={{ minWidth: 0 }}>
        <div className="t-ui truncate">{company.name}</div>
        <div className="t-caption muted truncate">
          {project.address} · for {client.name}
        </div>
      </div>
      <span className="spacer" />
      <span className="tpill chat-btn" aria-hidden>
        <IconMessageCircleFilled className="ti" size={16} />
        <span className="chat-btn__label">Message {company.first}</span>
      </span>
    </div>
  );
}

export function DecideButtons({ onDecide }: { onDecide: (d: Decision) => void }) {
  return (
    <>
      <button type="button" className="btn btn--outline" onClick={() => onDecide("declined")}>
        <IconX className="ti" size={16} aria-hidden />
        Decline
      </button>
      <button type="button" className="btn btn--good" onClick={() => onDecide("approved")}>
        <IconCheck className="ti" size={16} aria-hidden />
        Approve
      </button>
    </>
  );
}

const PHASE = { done: ["Done", IconCircleCheckFilled], active: ["In progress", IconCircleDot], next: ["Up next", IconCircleDashed], todo: ["Planned", IconCircleDashed] } as const;

export function LinkPage({ decision, onDecide }: { decision: Decision; onDecide: (d: Decision) => void }) {
  const changes = changesFor(decision);
  const totals = totalsFor(changes);
  const waiting = totals.pending.length;
  return (
    <div className="client__page">
      <section className="card client__hero">
        <div className="client__scene" aria-hidden>
          <DitherScene scene="rooftops" />
        </div>
        <span className="t-caption muted">{project.name}</span>
        <div className="t-greeting">
          Hi {client.first}, {project.headline}
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div className="meter meter--primary big-meter">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="row">
            <span className="t-caption">{progress}% complete</span>
            <span className="spacer" />
            <span className="t-caption muted">Finishes {fmtDay(project.finishesOn)}</span>
          </div>
        </div>
        <div className="change__facts">
          <div className="stat">
            <b className="truncate">Cabinets</b>
            <span>happening now</span>
          </div>
          <div className="stat">
            <b className="truncate">Backsplash · Dec 1</b>
            <span>what happens next</span>
          </div>
          <div className="stat">
            <b>{waiting}</b>
            <span>need{waiting === 1 ? "s" : ""} your decision</span>
          </div>
        </div>
      </section>

      {waiting > 0 && <div className="t-heading real__ask">Needs your decision</div>}
      {totals.pending.map((c) => (
        <ChangeCard key={c.id} change={c} agreed={totals.agreed} actions={<DecideButtons onDecide={onDecide} />} />
      ))}

      <div className="client__grid">
        <div className="card card--stack">
          <div className="panel__head" style={{ paddingBottom: 12 }}>
            <h3>What&apos;s included</h3>
            <span className="spacer" />
            <span className="t-caption muted">Quote approved {fmtStampDay(approvedAt)}</span>
          </div>
          {sections.map((s, i) => (
            <details key={s.name} className="qsec" open={i === 0}>
              <summary className="qsec__head">
                <span className="t-ui">{s.name}</span>
                <span className="spacer" />
                <span className="num t-ui">{cents(s.total)}</span>
              </summary>
              {s.items.map((it) => (
                <div key={it.name} className="qline" style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
                  <span>{it.name}</span>
                  <span className="muted">
                    {it.qty} {it.unit}
                  </span>
                  <span>{cents(it.unitPriceCents * it.qty)}</span>
                </div>
              ))}
            </details>
          ))}
        </div>
        <div className="card">
          <div className="panel__head">
            <h3>Your total</h3>
            <span className="spacer" />
            <span className="t-caption muted">Your final bill will match this</span>
          </div>
          <Ledger totals={totals} approvedAt={approvedAt} />
        </div>
      </div>

      <div className="card client__timeline">
        <div className="panel__head">
          <h3>Timeline</h3>
        </div>
        <div className="ctl">
          <ol className="tl ctl__list">
            {phases.map((p) => {
              const [label, Dot] = PHASE[p.status];
              return (
                <li key={p.name} className="tl__item ctl__item" data-s={p.status}>
                  <span className="tl__dot">
                    <Dot className="ti" size={16} aria-hidden />
                  </span>
                  <div className="ctl__main">
                    <span className="tl__name">{p.name}</span>
                    <span className="ctl__meta t-caption muted num">
                      {fmtDay(p.from)} – {fmtDay(p.to)}
                    </span>
                  </div>
                  <span className={`badge ${p.status === "active" ? "" : "badge--outline"}`}>{label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="card">
        <div className="panel__head" style={{ paddingBottom: 4 }}>
          <h3>Every change, and when</h3>
        </div>
        <History changes={changes} />
      </div>
    </div>
  );
}
