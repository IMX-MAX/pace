import { StoredIcon } from "@/components/ui/stored-icon";
import { IconCircleCheckFilled, IconCircleDashed, IconCircleDot } from "@/lib/icons";
import type { ReactNode } from "react";
import { fmtDay } from "@/lib/dates";
import type { Phase } from "@/server/queries/org";

const DOT = { done: IconCircleCheckFilled, active: IconCircleDot, next: IconCircleDashed, todo: IconCircleDashed };

type TimelineProps = { phases: Phase[]; blocked?: Map<string, string>; actions?: (phase: Phase) => ReactNode; empty?: string };

export function Timeline({ phases, blocked, actions, empty = "No phases on the schedule yet." }: TimelineProps) {
  if (!phases.length) return <div className="panel__body t-label muted">{empty}</div>;
  return (
    <div className="tl">
      {phases.map((p) => {
        const Dot = DOT[p.status];
        const why = blocked?.get(p.id);
        return (
          <div key={p.id} className="tl__item" data-s={p.status}>
            <span className="tl__dot">
              <Dot className="ti" size={16} aria-hidden />
            </span>
            <span className="tl__name">
              {p.icon && <StoredIcon name={p.icon} size={14} className="ti tl__icon" />}
              {p.name}
              {p.status === "active" && <span className="badge" style={{ marginLeft: 6 }}>In progress</span>}
              {p.status === "next" && <span className="badge badge--outline" style={{ marginLeft: 6 }}>Next</span>}
              {why && <span className="badge badge--wait" style={{ marginLeft: 6 }}>{why}</span>}
            </span>
            <span className="t-caption muted num">
              {fmtDay(p.startsOn)}
              {p.endsOn && p.endsOn !== p.startsOn ? ` – ${fmtDay(p.endsOn)}` : ""}
            </span>
            {actions?.(p)}
          </div>
        );
      })}
    </div>
  );
}
