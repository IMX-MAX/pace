import { IconHourglassFilled } from "@/lib/icons";
import { fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import { type agreedTotals, taxOn } from "@/server/totals";

type Totals = ReturnType<typeof agreedTotals<{ number: number; title: string; amountCents: number; scheduleDays: number; status: string }>>;

/** Original quote → each approved change → agreed total. The same ledger appears on both sides. */
export function Ledger({ totals, approvedAt, showPending = true, taxRateBps = 0 }: { totals: Totals; approvedAt: Date | null; showPending?: boolean; taxRateBps?: number }) {
  const tax = taxOn(totals.agreed, taxRateBps);
  return (
    <div className="ledger">
      <div className="ledger__row">
        <span>Original quote</span>
        <span className="t-caption muted">{approvedAt ? `approved ${fmtStampDay(approvedAt)}` : "not approved yet"}</span>
        <b>{cents(totals.base)}</b>
      </div>
      {totals.approved.map((c) => (
        <div key={c.number} className="ledger__row ledger__row--sub">
          <span className="mono">CO-{c.number}</span>
          <span className="truncate">{c.title}</span>
          <b>{cents(c.amountCents, { sign: true })}</b>
        </div>
      ))}
      <div className="ledger__total">
        <span className="t-ui">Agreed total</span>
        <span className="t-metric">{cents(totals.agreed)}</span>
      </div>
      {tax > 0 && totals.agreed > 0 && (
        <div className="ledger__row">
          <span className="muted">With tax ({taxRateBps / 100}%)</span>
          <span />
          <b>{cents(totals.agreed + tax)}</b>
        </div>
      )}
      {showPending && totals.pending.length > 0 && (
        <div className="ledger__row ledger__row--sub" style={{ paddingLeft: 0 }}>
          <IconHourglassFilled className="ti" size={14} aria-hidden />
          <span>
            {totals.pending.length} change{totals.pending.length > 1 ? "s" : ""} awaiting approval
          </span>
          <b>{cents(totals.pendingAmount, { sign: true })}</b>
        </div>
      )}
    </div>
  );
}
