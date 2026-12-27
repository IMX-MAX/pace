import type { ReactNode } from "react";
import { fmtDay } from "@/lib/dates";
import { cents } from "@/lib/money";

export type InvoiceRow = { id: string; label: string; number: string | null; amountCents: number; state: "ready" | "sent" | "late" | "paid" | "rolled"; note: string; action?: ReactNode };

const STATE = { ready: ["badge badge--outline", "Not billed"], sent: ["badge badge--wait", "Sent"], late: ["badge badge--danger", "Overdue"], paid: ["badge badge--good", "Paid"], rolled: ["badge badge--outline", "On final bill"] } as const;

/** Every payment on the job in order: billed, paid, or still to bill. */
export function InvoiceRows({ rows }: { rows: InvoiceRow[] }) {
  return (
    <ol className="invs">
      {rows.map((r) => (
        <li key={r.id} className="invs__row" data-state={r.state}>
          <span className="invs__dot" aria-hidden />
          <span className="invs__main">
            <b className="truncate">{r.label}</b>
            <span className="t-caption muted truncate">{[r.number, r.note].filter(Boolean).join(" · ")}</span>
          </span>
          <span className={STATE[r.state][0]}>{STATE[r.state][1]}</span>
          <b className="num invs__amount">{cents(r.amountCents)}</b>
          <span className="invs__act">{r.action}</span>
        </li>
      ))}
    </ol>
  );
}

export type BudgetRow = { id: string; title: string; price: number; budget: number | null; spent: number };

/** What each section sold for, what you planned to spend and what you have spent. */
export function BudgetTable({ rows, unassigned }: { rows: BudgetRow[]; unassigned: number }) {
  const planned = rows.reduce((a, r) => a + (r.budget ?? 0), 0);
  const spent = rows.reduce((a, r) => a + r.spent, 0) + unassigned;
  return (
    <div className="budget">
      <div className="budget__row budget__row--head">
        <span>Section</span>
        <span>Quoted</span>
        <span>Budget</span>
        <span>Spent</span>
        <span>Left</span>
      </div>
      {rows.map((r) => {
        const left = r.budget === null ? null : r.budget - r.spent;
        return (
          <div key={r.id} className="budget__row" data-over={left !== null && left < 0 ? "" : undefined}>
            <span className="budget__name">
              <span className="truncate">{r.title}</span>
              <span className="budget__bar" aria-hidden>
                <i style={{ width: `${r.budget ? Math.min(100, (r.spent / r.budget) * 100) : 0}%` }} />
              </span>
            </span>
            <span data-label="Quoted">{cents(r.price)}</span>
            <span data-label="Budget">{r.budget === null ? "Not set" : cents(r.budget)}</span>
            <span data-label="Spent">{cents(r.spent)}</span>
            <span data-label="Left" className="budget__left">{left === null ? "—" : left < 0 ? `${cents(-left)} over` : cents(left)}</span>
          </div>
        );
      })}
      {unassigned > 0 && (
        <div className="budget__row">
          <span className="budget__name">
            <span className="muted">Not assigned to a section</span>
          </span>
          <span />
          <span />
          <span data-label="Spent">{cents(unassigned)}</span>
          <span />
        </div>
      )}
      <div className="budget__row budget__row--sum">
        <span>Total</span>
        <span data-label="Quoted">{cents(rows.reduce((a, r) => a + r.price, 0))}</span>
        <span data-label="Budget">{planned ? cents(planned) : "Not set"}</span>
        <span data-label="Spent">{cents(spent)}</span>
        <span data-label="Left" className="budget__left">{planned ? (planned - spent < 0 ? `${cents(spent - planned)} over` : cents(planned - spent)) : "—"}</span>
      </div>
    </div>
  );
}

export type Step = { id: string; title: string; detail: string; who: string; tone: "wait" | "danger" | "you"; action: ReactNode };

/** What this job needs next, and from whom. */
export function NextSteps({ steps, empty }: { steps: Step[]; empty: string }) {
  if (!steps.length) return <p className="next__clear">{empty}</p>;
  return (
    <ul className="next">
      {steps.map((s) => (
        <li key={s.id} className="next__row" data-tone={s.tone}>
          <span className="next__who">{s.who}</span>
          <span className="next__main">
            <b className="truncate">{s.title}</b>
            <span className="t-caption muted truncate">{s.detail}</span>
          </span>
          {s.action}
        </li>
      ))}
    </ul>
  );
}

export type LogItem = { id: string; day: string; crew: number; weather: string | null; work: string; delays: string | null; shared?: boolean; author?: string | null };

/** One day on site. */
export function LogEntry({ log, children, tools }: { log: LogItem; children?: ReactNode; tools?: ReactNode }) {
  return (
    <article className="log">
      <header className="log__day">
        <b>{fmtDay(log.day)}</b>
        <span>{new Date(`${log.day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })}</span>
      </header>
      <div className="log__body">
        <div className="log__facts">
          {log.crew > 0 && <span>{log.crew} on site</span>}
          {log.weather && <span>{log.weather}</span>}
          {log.shared !== undefined && <span>{log.shared ? "Client can see" : "Team only"}</span>}
          {log.author && <span>{log.author}</span>}
          {tools && <span className="log__tools">{tools}</span>}
        </div>
        <p>{log.work}</p>
        {log.delays && (
          <p className="log__delay">
            <b>Delay</b> {log.delays}
          </p>
        )}
        {children}
      </div>
    </article>
  );
}
