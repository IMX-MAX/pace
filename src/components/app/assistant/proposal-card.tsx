"use client";

import type { Proposal } from "@/content/assistant";

type Props = { proposal: Proposal; settled?: "approved" | "declined"; onSettle: (s: "approved" | "declined") => void };

/** A change the assistant wants to make. It waits here until the contractor decides. */
export function ProposalCard({ proposal: p, settled, onSettle }: Props) {
  return (
    <div className="prop" data-settled={settled}>
      <div className="prop__head">
        <b>{p.title}</b>
        <span className={`badge ${settled === "approved" ? "badge--good" : settled ? "badge--outline" : "badge--wait"}`}>{settled === "approved" ? "Approved" : settled ? "Declined" : "Needs your OK"}</span>
      </div>
      <span className="t-caption muted">{p.example ? `Example · ${p.job}` : p.job}</span>
      <dl>
        {p.lines.map((l) => (
          <div key={l.label}>
            <dt>{l.label}</dt>
            <dd>
              {l.from && <s>{l.from}</s>} {l.to}
            </dd>
          </div>
        ))}
      </dl>
      {settled ? (
        <p>{p.example ? "This was an example, so nothing changed." : settled === "approved" ? "Done." : "Nothing changed."}</p>
      ) : (
        <>
          {p.clientSees && <p>{p.clientSees}</p>}
          <div className="prop__acts">
            <button type="button" className="btn btn--outline btn--sm" onClick={() => onSettle("declined")}>Decline</button>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => onSettle("approved")}>Approve</button>
          </div>
        </>
      )}
    </div>
  );
}
