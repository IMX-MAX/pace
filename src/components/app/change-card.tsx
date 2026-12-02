import type { ReactNode } from "react";
import { fmtStamp } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { ChangeOrder } from "@/server/queries/org";
import { ChangeBadge } from "./status-badge";

const days = (n: number) => (n === 0 ? "No change" : `${n > 0 ? "+" : "−"}${Math.abs(n)} day${Math.abs(n) === 1 ? "" : "s"}`);

/** The work, the price difference, the new total and the schedule effect, before anyone approves. */
export function ChangeCard({ change, agreed, actions }: { change: ChangeOrder; agreed: number; actions?: ReactNode }) {
  const pending = change.status === "pending";
  return (
    <div className="card change" data-status={change.status}>
      <div className="row">
        <span className="mono t-caption muted">CO-{change.number}</span>
        <ChangeBadge status={change.status} />
        <span className="spacer" />
        <span className="t-caption muted">Sent {fmtStamp(change.sentAt)}</span>
      </div>
      <div>
        <div className="t-heading">{change.title}</div>
        {change.description && <div className="t-label muted" style={{ marginTop: 2 }}>{change.description}</div>}
      </div>
      <div className="change__facts">
        <div className="stat">
          <b className="num">{cents(change.amountCents, { sign: true })}</b>
          <span>price difference</span>
        </div>
        <div className="stat">
          <b className="num">{cents(agreed + (pending ? change.amountCents : 0))}</b>
          <span>{pending ? "new agreed total" : "agreed total"}</span>
        </div>
        <div className="stat">
          <b>{days(change.scheduleDays)}</b>
          <span>{change.scheduleDays ? "to the finish date" : "finish date holds"}</span>
        </div>
      </div>
      {actions && <div className="change__actions">{actions}</div>}
    </div>
  );
}
