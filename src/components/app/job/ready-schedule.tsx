"use client";

import { type CSSProperties, useState } from "react";
import { dropSchedule, fillSchedule, keepSchedule } from "@/app/actions/ready-schedules";
import { Field, FormDialog } from "@/components/app/form-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { StoredIcon } from "@/components/ui/stored-icon";
import { useRunAction } from "@/components/ui/use-run-action";
import { READY_SCHEDULES } from "@/content/schedules";
import { daysBetween, fmtDay } from "@/lib/dates";
import { IconCalendarTime, IconDeviceFloppy, IconX } from "@/lib/icons";
import { layOut, type Step } from "@/lib/schedule-plan";

type Saved = { id: string; name: string; steps: Step[] };

const length = (steps: Step[]) => {
  const days = Math.max(...steps.map((s) => s.start + s.days));
  const weeks = Math.round(days / 5);
  return weeks < 2 ? `${days} days` : `About ${weeks} weeks`;
};

function Picker({ saved, defaultStart, have }: { saved: Saved[]; defaultStart: string; have: number }) {
  const [pick, setPick] = useState(saved[0]?.id ?? READY_SCHEDULES[0].id);
  const [startsOn, setStartsOn] = useState(defaultStart);
  const [weekends, setWeekends] = useState(false);
  const run = useRunAction();
  const all = [...saved.map((s) => ({ ...s, label: s.name, icon: "date", mine: true })), ...READY_SCHEDULES.map((r) => ({ ...r, mine: false }))];
  const chosen = all.find((s) => s.id === pick) ?? all[0];
  const plan = startsOn ? layOut(chosen.steps, startsOn, weekends) : [];
  const from = plan.reduce((m, p) => (p.startsOn < m ? p.startsOn : m), plan[0]?.startsOn ?? "");
  const to = plan.reduce((m, p) => (p.endsOn > m ? p.endsOn : m), plan[0]?.endsOn ?? "");
  const span = plan.length ? daysBetween(from, to) + 1 : 1;
  return (
    <>
      <input type="hidden" name="schedule" value={chosen.id} />
      <div className="ready" role="radiogroup" aria-label="Schedule">
        {all.map((s) => (
          <span key={s.id} className="ready__pick">
            <button type="button" role="radio" aria-checked={s.id === chosen.id} onClick={() => setPick(s.id)}>
              <StoredIcon name={s.icon} size={18} />
              <span><b>{s.label}</b><span>{length(s.steps)}</span></span>
            </button>
            {s.mine && <button type="button" className="icon-btn" aria-label={`Delete ${s.label}`} onClick={() => run(() => dropSchedule(s.id), { confirm: { title: `Delete "${s.label}"?`, body: "Jobs that already used it keep their dates.", confirmLabel: "Delete", tone: "danger" } })}><IconX className="ti" size={13} aria-hidden /></button>}
          </span>
        ))}
      </div>
      <div className="field-row ready__when">
        <Field label="Work starts"><DatePicker name="startsOn" value={startsOn} onChange={setStartsOn} required aria-label="Work starts" /></Field>
        <label className="share-row"><b>We work weekends</b><input type="checkbox" className="switch-input" name="weekends" checked={weekends} onChange={(e) => setWeekends(e.target.checked)} /></label>
      </div>
      {plan.length > 0 && (
        <div className="ready__plan">
          <div className="ready__sum"><span>{plan.length} phases</span><span>{fmtDay(from)} – {fmtDay(to, { year: true })}</span></div>
          <ol>
            {plan.map((p, i) => (
              <li key={`${p.name}-${i}`}>
                <span className="truncate">{p.name}</span>
                <span className="ready__track" aria-hidden><i style={{ "--from": daysBetween(from, p.startsOn) / span, "--for": (daysBetween(p.startsOn, p.endsOn) + 1) / span } as CSSProperties} /></span>
                <span className="num">{fmtDay(p.startsOn)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {have > 0 && <p className="ready__have">The {have === 1 ? "phase" : `${have} phases`} already on this job {have === 1 ? "stays" : "stay"} where {have === 1 ? "it is" : "they are"}.</p>}
    </>
  );
}

export function ReadyScheduleDialog({ projectId, saved, defaultStart, have, first }: { projectId: string; saved: Saved[]; defaultStart: string; have: number; first: string }) {
  return (
    <FormDialog trigger={<><IconCalendarTime className="ti" size={14} aria-hidden />Ready-made</>} triggerClassName={`btn ${have ? "btn--outline" : "btn--primary"} btn--sm`} title="Fill in the schedule" description={`Typical lengths to start from. Drag any phase to change it after. ${first} sees the dates on their link.`} submitLabel="Fill it in" action={fillSchedule} hidden={{ projectId }} width={560}>
      <Picker saved={saved} defaultStart={defaultStart} have={have} />
    </FormDialog>
  );
}

export function KeepScheduleDialog({ projectId, name }: { projectId: string; name: string }) {
  return (
    <FormDialog trigger={<><IconDeviceFloppy className="ti" size={14} aria-hidden />Save for next time</>} triggerClassName="btn btn--ghost btn--sm" title="Save this schedule for next time" description="Keeps the phases, their order and how long each one takes. The dates come from the next job's start." submitLabel="Save schedule" action={keepSchedule} hidden={{ projectId }}>
      <Field label="Call it"><input className="input" name="name" required maxLength={60} defaultValue={name.slice(0, 60)} /></Field>
    </FormDialog>
  );
}
