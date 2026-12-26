"use client";

import { beforeOutlets, finalTotal, job, outletChange, pastChanges, quoteTotal } from "@/content/sample-job";
import { useCountTo } from "@/hooks/use-count-to";
import { money } from "@/lib/format";

const totals = [0, quoteTotal, beforeOutlets, beforeOutlets, finalTotal, finalTotal];

/* The job record. Each chapter of the story writes the next line. */
export function RecordSheet({ chapter, onApprove }: { chapter: number; onApprove: () => void }) {
  const total = useCountTo<HTMLElement>(totals[chapter]);
  const approved = chapter >= 4;

  const lines = [
    {
      from: 1,
      until: 1,
      date: "Oct 5",
      title: "Quote approved",
      amount: money(quoteTotal),
      detail: <p>Approved by {job.client} from her link.</p>,
    },
    {
      from: 2,
      until: 2,
      date: "Nov 6",
      title: "CO-1 to CO-3 approved",
      amount: money(beforeOutlets - quoteTotal, true),
      detail: <p>{pastChanges.map((c) => c.title).join(". ")}.</p>,
    },
    {
      from: 2,
      until: 2,
      date: "Nov 18",
      title: "Cabinets in",
      amount: "6 photos",
      detail: null,
    },
    {
      from: 3,
      until: 4,
      date: outletChange.date,
      title: `CO-${outletChange.number}`,
      amount: money(outletChange.amount, true),
      status: approved ? "Approved" : "Waiting on client",
      detail: approved ? (
        <p>{outletChange.title}. Approved by {job.client} at 4:12 pm. The finish date stays the same.</p>
      ) : (
        <div className="sheet__ask">
          <p>{outletChange.title}. New agreed total {money(finalTotal)}. The finish date stays the same.</p>
          <button type="button" className="action action--small" onClick={onApprove} tabIndex={chapter === 3 ? 0 : -1}>
            Approve
          </button>
        </div>
      ),
    },
    {
      from: 5,
      until: 5,
      date: "Dec 19",
      title: "Final bill sent",
      amount: money(finalTotal),
      detail: <p>Matches the agreed total: the quote plus four approved changes.</p>,
    },
  ];

  return (
    <div className="sheet" data-on={chapter > 0 || undefined}>
      <header className="sheet__head">
        <div>
          <b>{job.address}</b>
          <span>{job.name}</span>
        </div>
        <div className="sheet__total">
          <span className="mono">Agreed total</span>
          <b ref={total}>$0</b>
        </div>
      </header>
      <ol>
        {lines.map((l) => {
          const state = chapter < l.from ? "next" : chapter > l.until ? "past" : "now";
          return (
            <li key={l.title} data-state={state} inert={state === "next"}>
              <div className="sheet__row">
                <span className="mono">{l.date}</span>
                <b>{l.title}</b>
                {l.status ? (
                  <span className="status" data-status={approved ? "approved" : "review"}>
                    {l.status}
                  </span>
                ) : null}
                <span className="sheet__amount">{l.amount}</span>
              </div>
              {l.detail ? (
                <div className="sheet__detail">
                  <div>{l.detail}</div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
