"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { runProposal } from "@/app/actions/assistant";
import type { Proposal } from "@/content/assistant";

type Props = { proposal: Proposal; settled?: "approved" | "declined"; onSettle: (s: "approved" | "declined") => void };

/** A change the assistant wants to make. It waits here until the contractor decides, and only then runs. */
export function ProposalCard({ proposal: p, settled, onSettle }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    if (p.example || !p.run) return onSettle("approved");
    setBusy(true);
    setError(null);
    try {
      const r = await runProposal(p.run);
      if (!r.ok) return setError(r.error);
      onSettle("approved");
      if (p.run.tool === "start_job") return router.push(`/app/projects/${(r.data as { id: string }).id}/quote`);
      // An open quote editor holds its own copy of the lines, so it has to load the new ones.
      if (p.run.tool === "add_quote_lines" && window.location.pathname.endsWith(`${String(p.run.args.projectId)}/quote`)) window.location.reload();
      else router.refresh();
    } catch {
      setError("We couldn't reach Pace. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="prop" data-settled={settled}>
      <div className="prop__head">
        <b>{p.title}</b>
        <span className={`badge ${settled === "approved" ? "badge--good" : settled ? "badge--outline" : "badge--wait"}`}>{settled === "approved" ? "Approved" : settled ? "Declined" : "Needs your OK"}</span>
      </div>
      <span className="t-caption muted">{p.example ? `Example · ${p.job}` : p.job}</span>
      <dl>
        {p.lines.map((l, i) => (
          <div key={i}>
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
          {error && <p className="prop__error" role="alert">{error}</p>}
          <div className="prop__acts">
            <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => onSettle("declined")}>Decline</button>
            <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => void approve()}>{busy ? "Working…" : "Approve"}</button>
          </div>
        </>
      )}
    </div>
  );
}
