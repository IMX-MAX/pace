import { fmtStamp } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { ChangeOrder } from "@/server/queries/org";
import { type Mark, SignatureInk } from "@/components/signing/signature-mark";
import { ChangeBadge } from "./status-badge";

export function History({ changes, marks, empty = "No changes yet. Anything extra goes here, with when it was sent and decided." }: { changes: ChangeOrder[]; empty?: string; marks?: Map<string, Mark> }) {
  if (!changes.length) return <div className="panel__body t-label muted">{empty}</div>;
  return (
    <div className="history">
      {[...changes].reverse().map((c) => (
        <div key={c.id} className="history__row">
          <span className="mono t-caption muted">CO-{c.number}</span>
          <div style={{ minWidth: 0 }}>
            <div className="truncate" style={{ fontWeight: 500 }}>{c.title}</div>
            <div className="t-caption muted">
              Sent {fmtStamp(c.sentAt)}
              {c.decidedAt ? ` · ${c.status} ${fmtStamp(c.decidedAt)}` : ""}
              {marks?.has(c.id) && ` · signed by ${marks.get(c.id)!.signerName}`}
            </div>
            {marks?.has(c.id) && <div className="history__ink"><SignatureInk path={marks.get(c.id)!.path} name={marks.get(c.id)!.signerName} /></div>}
          </div>
          <ChangeBadge status={c.status} />
          <b className="num">{cents(c.amountCents, { sign: true })}</b>
        </div>
      ))}
    </div>
  );
}
