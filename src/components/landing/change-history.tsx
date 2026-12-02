import { money } from "@/lib/format";

export type HistoryRow = { id: string; title: string; when: string; amount: number; status: "approved" | "pending" | "declined" };

const badge = {
  approved: <span className="badge badge--good">Approved</span>,
  pending: <span className="badge badge--wait">Awaiting client</span>,
  declined: <span className="badge badge--outline">Declined</span>,
};

export function ChangeHistory({ rows }: { rows: HistoryRow[] }) {
  return (
    <div className="co-hist card card--stack" style={{ flex: 1 }}>
      {rows.map((r) => (
        <div key={r.id} className="history__row">
          <span className="mono t-caption muted">{r.id}</span>
          <div style={{ minWidth: 0 }}>
            <div className="truncate" style={{ fontWeight: 500 }}>{r.title}</div>
            <div className="t-caption muted">{r.when}</div>
          </div>
          <span className="num" style={{ fontWeight: 500 }}>{money(r.amount, true)}</span>
          {badge[r.status]}
        </div>
      ))}
    </div>
  );
}
