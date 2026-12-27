"use client";

import { todayString } from "@/lib/dates";
import { fmtMinutes, fmtTime, forgotten, workedMinutes } from "@/lib/hours";
import type { Running } from "@/server/queries/time";
import { useNow } from "./use-now";

/** Who else is working right now, and where. */
export function OnTheClock({ people }: { people: Running[] }) {
  const now = useNow(people.length > 0);
  return (
    <section className="card">
      <div className="panel__head"><h3>On the clock</h3><span className="spacer" />{people.length > 0 && <span className="t-caption muted">{people.length} working</span>}</div>
      {people.length === 0 ? (
        <p className="next__clear">Nobody else is clocked in right now.</p>
      ) : (
        <ul className="working">
          {people.map((p) => {
            const late = now !== null && forgotten(p.startedAt, todayString(), now);
            return (
              <li key={`${p.memberId}${p.startedAt}`} data-state={late ? "late" : p.breakStartedAt ? "break" : "on"}>
                <span className="onclock__dot" aria-hidden />
                <span className="working__main"><b className="truncate">{p.name}</b><span className="t-caption muted truncate">{[p.job, p.section].filter(Boolean).join(" · ")}</span></span>
                <span className="t-caption muted">{late ? "Forgot to stop?" : p.breakStartedAt ? "On a break" : now === null ? `Since ${fmtTime(p.startedAt)}` : fmtMinutes(workedMinutes(p, now))}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
