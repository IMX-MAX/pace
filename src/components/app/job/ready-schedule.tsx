"use client";

import { type CSSProperties, useState, useTransition } from "react";
import { dropSchedule, fillSchedule, keepSchedule, planFromQuote } from "@/app/actions/ready-schedules";
import { DitherScene } from "@/components/art/dither-scene";
import { Field, FormDialog } from "@/components/app/form-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { StoredIcon } from "@/components/ui/stored-icon";
import { useRunAction } from "@/components/ui/use-run-action";
import { READY_SCHEDULES } from "@/content/schedules";
import { daysBetween, fmtDay } from "@/lib/dates";
import { IconCalendarTime, IconDeviceFloppy, IconRestart, IconX } from "@/lib/icons";
import { layOut, type Step, without } from "@/lib/schedule-plan";

type Saved = { id: string; name: string; steps: Step[] };

const QUOTE = "quote";
const length = (steps: Step[]) => {
  const days = Math.max(...steps.map((s) => s.start + s.days));
  const weeks = Math.round(days / 5);
  return weeks < 2 ? `${days} days` : `About ${weeks} weeks`;
};

/** `plan` says whether Pace can read this job's quote. `closest` is the ready-made one most like it. */
type Fit = { plan: boolean; closest: string | null };

function Picker({ projectId, saved, defaultStart, have, fit }: { projectId: string; saved: Saved[]; defaultStart: string; have: number; fit: Fit }) {
  const [pick, setPick] = useState(fit.closest ?? saved[0]?.id ?? READY_SCHEDULES[0].id);
  const [quoted, setQuoted] = useState<Step[] | null>(null);
  const [left, setLeft] = useState<Set<number>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [reading, start] = useTransition();
  const [startsOn, setStartsOn] = useState(defaultStart);
  const [weekends, setWeekends] = useState(false);
  const run = useRunAction();
  const choose = (id: string) => (setPick(id), setLeft(new Set()));
  const read = () =>
    start(async () => {
      setError(null);
      const r = await planFromQuote(projectId).catch(() => null);
      if (!r?.ok) return setError(r?.error ?? "We couldn't reach Pace. Check your connection and try again.");
      setQuoted(r.data);
      choose(QUOTE);
    });
  const all = [...saved.map((s) => ({ ...s, label: s.name, icon: "date", mine: true })), ...READY_SCHEDULES.map((r) => ({ ...r, mine: false }))];
  const fromQuote = pick === QUOTE && quoted;
  const chosen = all.find((s) => s.id === pick) ?? all[0];
  const steps = fromQuote || chosen.steps;
  const kept = without(steps, left);
  const plan = startsOn ? layOut(kept, startsOn, weekends) : [];
  const names = steps.flatMap((s, i) => (left.has(i) ? [] : [i]));
  const from = plan.reduce((m, p) => (p.startsOn < m ? p.startsOn : m), plan[0]?.startsOn ?? "");
  const to = plan.reduce((m, p) => (p.endsOn > m ? p.endsOn : m), plan[0]?.endsOn ?? "");
  const span = plan.length ? daysBetween(from, to) + 1 : 1;
  return (
    <>
      <input type="hidden" name="steps" value={JSON.stringify(kept)} />
      {fit.plan && (
        <button type="button" className="ready__quote" data-on={fromQuote ? "" : undefined} aria-busy={reading} disabled={reading} onClick={quoted && !fromQuote ? () => choose(QUOTE) : read}>
          <DitherScene scene="orb" cell={1} />
          <span>
            <b>{reading ? "Reading the quote…" : quoted ? "Planned from this quote" : "Plan it from the quote"}</b>
            <span>{reading ? "This takes a few seconds" : quoted ? `${length(quoted)}${fromQuote ? " · click to plan it again" : ""}` : "Pace reads the quote and works out the phases this job needs"}</span>
          </span>
        </button>
      )}
      {error && <p className="ready__error" role="alert">{error}</p>}
      {fit.plan && <span className="ready__or">Or start from a typical one</span>}
      <div className="ready" role="radiogroup" aria-label="Schedule">
        {all.map((s) => (
          <span key={s.id} className="ready__pick">
            <button type="button" role="radio" aria-checked={!fromQuote && s.id === chosen.id} onClick={() => choose(s.id)}>
              <StoredIcon name={s.icon} size={18} />
              <span><b>{s.label}</b><span>{s.id === fit.closest ? "Closest to this job" : length(s.steps)}</span></span>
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
          <div className="ready__sum"><span>{plan.length} {plan.length === 1 ? "phase" : "phases"}{left.size > 0 && <button type="button" className="ready__back" onClick={() => setLeft(new Set())}><IconRestart className="ti" size={13} aria-hidden />Put {left.size} back</button>}</span><span>{fmtDay(from)} – {fmtDay(to, { year: true })}</span></div>
          <ol>
            {plan.map((p, i) => (
              <li key={names[i]}>
                <span className="truncate">{p.name}</span>
                <span className="ready__track" aria-hidden><i style={{ "--from": daysBetween(from, p.startsOn) / span, "--for": (daysBetween(p.startsOn, p.endsOn) + 1) / span } as CSSProperties} /></span>
                <span className="num">{fmtDay(p.startsOn)}</span>
                <button type="button" className="icon-btn" aria-label={`Leave out ${p.name}`} disabled={plan.length === 1} onClick={() => setLeft((l) => new Set([...l, names[i]]))}><IconX className="ti" size={13} aria-hidden /></button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {have > 0 && <p className="ready__have">The {have === 1 ? "phase" : `${have} phases`} already on this job {have === 1 ? "stays" : "stay"} where {have === 1 ? "it is" : "they are"}.</p>}
    </>
  );
}

export function ReadyScheduleDialog({ projectId, saved, defaultStart, have, first, fit }: { projectId: string; saved: Saved[]; defaultStart: string; have: number; first: string; fit: Fit }) {
  return (
    <FormDialog trigger={<><IconCalendarTime className="ti" size={14} aria-hidden />Plan it</>} triggerClassName={`btn ${have ? "btn--outline" : "btn--primary"} btn--sm`} title="Fill in the schedule" description={`Take out anything you don't need. You can drag any phase to change it after. ${first} sees the dates on their link.`} submitLabel="Fill it in" action={fillSchedule} hidden={{ projectId }} width={560}>
      <Picker projectId={projectId} saved={saved} defaultStart={defaultStart} have={have} fit={fit} />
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
