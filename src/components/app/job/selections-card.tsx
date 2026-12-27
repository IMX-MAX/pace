import { WithdrawSelection, AskSelectionDialog } from "@/components/app/job/job-dialogs";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { SharedRecord } from "@/server/queries/project";

type Props = { taxed: boolean; selections: SharedRecord["selections"]; changes: SharedRecord["changes"]; approved: boolean; settled: boolean; projectId: string; first: string };

/** Finishes the client picks, each against its allowance. */
export function SelectionsCard({ taxed, selections, changes, approved, settled, projectId, first }: Props) {
  return (
    <div className="card">
      <div className="panel__head" style={{ paddingBottom: 4 }}>
        <h3>Selections</h3><span className="spacer" />
        {approved && !settled && <AskSelectionDialog taxed={taxed} projectId={projectId} first={first} />}
      </div>
      {selections.length === 0 && <div className="panel__body t-label muted">{approved ? `Give ${first} options for tile, fixtures or counters. If the pick costs more than you allowed, the difference goes out as a change.` : `Selections open once ${first} approves the quote.`}</div>}
      {selections.map((s) => {
        const pick = s.options.find((o) => o.id === s.chosenOptionId);
        const co = changes.find((c) => c.id === s.changeOrderId);
        return (
          <div key={s.id} className="selrow">
            <div className="selrow__head">
              <b className="truncate">{s.title}</b>
              <span className="t-caption muted">{cents(s.allowanceCents)} allowance</span>
              <span className="spacer" />
              {pick ? <span className="badge badge--good">Picked {fmtStampDay(s.decidedAt)}</span> : <span className="badge badge--wait">{s.dueOn ? `Needed by ${fmtDay(s.dueOn)}` : `Waiting on ${first}`}</span>}
              {!pick && <WithdrawSelection id={s.id} />}
            </div>
            <ul>
              {s.options.map((o) => {
                const diff = o.priceCents - s.allowanceCents;
                return (
                  <li key={o.id} data-on={o.id === s.chosenOptionId ? "" : undefined}>
                    <span className="selrow__name">
                      {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
                      {o.picture && <img src={`/api/options/${o.id}`} alt="" loading="lazy" />}
                      {o.url ? <a className="truncate" href={o.url} target="_blank" rel="noopener noreferrer nofollow">{o.name}</a> : <span className="truncate">{o.name}</span>}
                    </span>
                    <span className="num">{cents(o.priceCents)}</span>
                    <span className="t-caption muted num">{diff ? cents(diff, { sign: true }) : "included"}{o.id === s.chosenOptionId && co ? ` · CO-${co.number} ${co.status}` : ""}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
