"use client";

import { useState } from "react";
import { finalTotal, quoteTotal, receipts, spent } from "@/content/sample-job";
import { money } from "@/lib/format";

type View = "crew" | "client";

const of = (kind: string) => receipts.filter((r) => r.kind === kind).reduce((sum, r) => sum + r.amount, 0);

/* The figures on one job, and who can see each. */
const rows: { name: string; value: string; own?: boolean }[] = [
  { name: "Original quote", value: money(quoteTotal) },
  { name: "Four approved changes", value: money(finalTotal - quoteTotal, true) },
  { name: "Agreed total", value: money(finalTotal) },
  { name: "Materials", value: money(of("Materials")), own: true },
  { name: "Labour", value: money(of("Labour")), own: true },
  { name: "Subcontractors", value: money(of("Subcontractors")), own: true },
  { name: "Projected margin", value: `${money(finalTotal - spent)} · ${Math.round((1 - spent / finalTotal) * 100)}%`, own: true },
  { name: "Internal note", value: "Order two spare cabinet doors.", own: true },
];

/* The same job seen from both sides. Private cells are struck out, not just hidden. */
export function TwoViews() {
  const [view, setView] = useState<View>("crew");
  const hidden = view === "client";

  return (
    <div className="views" data-view={view}>
      <div className="toggle" role="group" aria-label="Whose view">
        <button type="button" aria-pressed={!hidden} onClick={() => setView("crew")}>
          Your crew
        </button>
        <button type="button" aria-pressed={hidden} onClick={() => setView("client")}>
          Your client
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">On the job</th>
            <th scope="col">Sample job</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name} style={{ "--i": i } as React.CSSProperties}>
              <th scope="row">{r.name}</th>
              {r.own ? (
                <td className="private">
                  <span className="private__value" aria-hidden={hidden || undefined}>
                    {r.value}
                  </span>
                  {hidden ? <span className="sr-only">Hidden from the client</span> : null}
                  <span className="private__bar" aria-hidden />
                </td>
              ) : (
                <td>{r.value}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mono views__foot" role="status">
        {hidden ? "What Maria sees. Struck cells are never sent to her link." : "What you see. Costs and notes stay with your crew."}
      </p>
    </div>
  );
}
