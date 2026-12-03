import { StoredIcon } from "@/components/ui/stored-icon";
import { daysBetween, fmtDay, todayString } from "@/lib/dates";
import { IconCircleCheckFilled, IconCircleDashed, IconCircleDot } from "@/lib/icons";
import type { Phase } from "@/server/queries/org";

const DOT = { done: IconCircleCheckFilled, active: IconCircleDot, next: IconCircleDashed, todo: IconCircleDashed };
const LABEL = { done: "Done", active: "In progress", next: "Up next", todo: "Planned" };

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function when(p: Phase, today: string): string | null {
  if (p.status === "done" || !p.startsOn) return null;
  const end = p.endsOn ?? p.startsOn;
  if (p.status === "active") {
    const left = daysBetween(today, end);
    return left > 0 ? `${plural(left, "day")} left` : left === 0 ? "Wraps up today" : "Running past its date";
  }
  const until = daysBetween(today, p.startsOn);
  return until > 0 ? `Starts in ${plural(until, "day")}` : until === 0 ? "Starts today" : null;
}

/** The client's view of the schedule: every phase in order, its dates, how long it runs and what's holding it up. */
type Props = { phases: Phase[]; waiting: Map<string, string[]>; finishesOn: string | null };

export function ClientTimeline({ phases, waiting, finishesOn }: Props) {
  if (!phases.length) return <div className="panel__body t-label muted">Your contractor will add the schedule here.</div>;
  const today = todayString();
  const done = phases.filter((p) => p.status === "done").length;
  const current = phases.find((p) => p.status === "active");
  const now = current ? current.name : done === phases.length ? "All done" : done === 0 ? "Not started" : "Between phases";
  // The job's finish date includes days added by approved changes; a phase can still run past it.
  const finish = [finishesOn, ...phases.map((p) => p.endsOn ?? p.startsOn)].filter((d): d is string => !!d).sort().at(-1);
  const pct = Math.round((done / phases.length) * 100);

  return (
    <div className="ctl">
      <div className="ctl__summary">
        <div className="ctl__fact"><span className="t-caption muted">Progress</span><b className="num">{done} of {phases.length} phases done</b></div>
        <div className="ctl__fact"><span className="t-caption muted">Now</span><b className="truncate">{now}</b></div>
        <div className="ctl__fact"><span className="t-caption muted">Expected finish</span><b className="num">{finish ? fmtDay(finish) : "Not set yet"}</b></div>
        <div className="meter meter--primary ctl__meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Phases done">
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="tl ctl__list">
        {phases.map((p) => {
          const Dot = DOT[p.status];
          const why = waiting.get(p.id);
          const days = p.startsOn ? daysBetween(p.startsOn, p.endsOn ?? p.startsOn) + 1 : null;
          const soon = when(p, today);
          return (
            <li key={p.id} className="tl__item ctl__item" data-s={p.status}>
              <span className="tl__dot"><Dot className="ti" size={16} aria-hidden /></span>
              <div className="ctl__main">
                <span className="tl__name">
                  {p.icon && <StoredIcon name={p.icon} size={14} className="ti tl__icon" />}
                  {p.name}
                </span>
                <span className="ctl__meta t-caption muted num">
                  {p.startsOn ? `${fmtDay(p.startsOn)}${p.endsOn && p.endsOn !== p.startsOn ? ` – ${fmtDay(p.endsOn)}` : ""}` : "Dates to be set"}
                  {days ? ` · ${plural(days, "day")}` : ""}
                  {soon ? ` · ${soon}` : ""}
                </span>
                {why && <span className="badge badge--wait ctl__wait">Waiting on your choice{why.length > 1 ? "s" : ""}: {why.join(", ")}</span>}
              </div>
              <span className={`badge ${p.status === "active" ? "" : "badge--outline"}`}>{LABEL[p.status]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
