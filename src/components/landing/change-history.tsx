import { money } from "@/lib/format";

export type HistoryRow = { id: string; title: string; when: string; amount: number; status: "approved" | "pending" | "declined" };

const label = {
  approved: "Approved",
  pending: "Awaiting client",
  declined: "Declined",
};

export function ChangeHistory({ rows }: { rows: HistoryRow[] }) {
  return (
    <div className="record co-hist">
      <header className="record__bar">
        <span>Change history</span>
        <span>{rows.length} on this job</span>
      </header>
      {rows.map((r) => (
        <div key={r.id} className="history__row">
          <span className="kicker">{r.id}</span>
          <div>
            <div>{r.title}</div>
            <div className="t-caption muted">{r.when}</div>
          </div>
          <span className="num">{money(r.amount, true)}</span>
          <span className={`record__status${r.status === "approved" ? " is-done" : ""}`}><i />{label[r.status]}</span>
        </div>
      ))}
    </div>
  );
}
