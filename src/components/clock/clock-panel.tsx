"use client";

import { useState, useTransition } from "react";
import { clockIn, clockOut, switchJob, toggleBreak } from "@/app/actions/time";
import { Select } from "@/components/ui/select";
import { useRunAction } from "@/components/ui/use-run-action";
import { dayInZone, fmtDay, todayString } from "@/lib/dates";
import { fmtClock, fmtMinutes, fmtTime, forgotten, workedSeconds } from "@/lib/hours";
import { IconArrowsExchange, IconCoffee, IconPlayerPlayFilled, IconPlayerStopFilled } from "@/lib/icons";
import type { ClockJob, Running } from "@/server/queries/time";
import type { ActionResult } from "@/server/result";
import { useNow } from "./use-now";

type Props = { clock: Running | null; jobs: ClockJob[]; lastJob: string | null };

/** Start, break, switch, stop. Big enough to use with gloves on. */
export function ClockPanel({ clock, jobs, lastJob }: Props) {
  const [mode, setMode] = useState<"home" | "switch" | "stop">("home");
  const [busy, start] = useTransition();
  const run = useRunAction();
  const go = (action: () => Promise<ActionResult>) => start(async () => void (await run(action, { after: () => setMode("home") })));

  if (!clock)
    return (
      <section className="card clock">
        <h2>Where are you working?</h2>
        <JobPick key="in" jobs={jobs} first={lastJob} busy={busy} label="Start" onPick={(job, section) => go(() => clockIn(job, section))} />
      </section>
    );

  const late = forgotten(clock.startedAt, todayString());
  return (
    <section className="card clock" data-state={late ? "late" : clock.breakStartedAt ? "break" : "on"}>
      {late ? (
        <Forgot clock={clock} busy={busy} onSave={(at) => go(() => clockOut(undefined, at))} />
      ) : mode === "switch" ? (
        <>
          <h2>Switch to</h2>
          <JobPick jobs={jobs} first={null} not={{ job: clock.projectId, section: clock.sectionId }} busy={busy} label="Switch" onPick={(job, section) => go(() => switchJob(job, section))} onBack={() => setMode("home")} />
        </>
      ) : mode === "stop" ? (
        <Stop clock={clock} busy={busy} onSave={(note) => go(() => clockOut(note))} onBack={() => setMode("home")} />
      ) : (
        <>
          <div className="clock__where"><b>{clock.job}</b>{clock.section && <span>{clock.section}</span>}</div>
          <Face clock={clock} />
          <div className="clock__acts">
            <button type="button" className="btn btn--soft" disabled={busy} onClick={() => go(() => toggleBreak(!clock.breakStartedAt))}>
              {clock.breakStartedAt ? <IconPlayerPlayFilled className="ti" size={18} aria-hidden /> : <IconCoffee className="ti" size={18} aria-hidden />}
              {clock.breakStartedAt ? "Back to work" : "Break"}
            </button>
            <button type="button" className="btn btn--soft" disabled={busy} onClick={() => setMode("switch")}><IconArrowsExchange className="ti" size={18} aria-hidden />Switch job</button>
            <button type="button" className="btn clock__stop" disabled={busy} onClick={() => setMode("stop")}><IconPlayerStopFilled className="ti" size={18} aria-hidden />Stop</button>
          </div>
        </>
      )}
    </section>
  );
}

function Face({ clock }: { clock: Running }) {
  const now = useNow();
  const resting = clock.breakStartedAt && now ? Math.max(0, Math.floor((now - new Date(clock.breakStartedAt).getTime()) / 1000)) : 0;
  return (
    <div className="clock__face">
      <b aria-hidden>{now === null ? "0:00:00" : fmtClock(workedSeconds(clock, now))}</b>
      <span>
        {clock.breakStartedAt ? `On a break for ${fmtMinutes(Math.floor(resting / 60))}` : `Started at ${fmtTime(clock.startedAt)}`}
        {clock.breakMinutes > 0 && ` · ${fmtMinutes(clock.breakMinutes)} of breaks`}
      </span>
    </div>
  );
}

function JobPick({ jobs, first, not, busy, label, onPick, onBack }: { jobs: ClockJob[]; first: string | null; not?: { job: string; section: string | null }; busy: boolean; label: string; onPick: (job: string, section: string | null) => void; onBack?: () => void }) {
  // The job from last time goes on top, since it's nearly always the one.
  const list = first ? [...jobs].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : jobs.filter((j) => j.id !== not?.job || j.sections.length > 0);
  const [jobId, setJobId] = useState(list[0]?.id ?? "");
  const [section, setSection] = useState("");
  const job = list.find((j) => j.id === jobId);
  if (!list.length) return <p className="clock__none">{onBack ? "There's no other job to switch to." : "There are no open jobs yet. Once there's one, you can clock in to it here."}{onBack && <button type="button" className="btn btn--outline" onClick={onBack}>Back</button>}</p>;
  return (
    <>
      <div className="clock__jobs" role="radiogroup" aria-label="Job">
        {list.map((j) => (
          <button key={j.id} type="button" role="radio" aria-checked={j.id === jobId} onClick={() => (setJobId(j.id), setSection(""))}>
            <span className="clock__tick" aria-hidden />
            <span className="clock__job"><b className="truncate">{j.name}</b>{(j.address || j.client) && <span className="truncate">{j.address || j.client}</span>}</span>
          </button>
        ))}
      </div>
      {job && job.sections.length > 0 && (
        <div className="field">
          <span className="field__label">What part of the work?</span>
          <Select key={job.id} value={section} onChange={setSection} aria-label="Part of the work" options={[{ value: "", label: "The whole job" }, ...job.sections.map((s) => ({ value: s.id, label: s.title }))]} />
        </div>
      )}
      <div className="clock__acts">
        {onBack && <button type="button" className="btn btn--soft" onClick={onBack} disabled={busy}>Back</button>}
        <button type="button" className="btn btn--primary clock__go" disabled={busy || !job} aria-busy={busy} onClick={() => job && onPick(job.id, section || null)}><IconPlayerPlayFilled className="ti" size={18} aria-hidden />{busy ? "One second…" : label}</button>
      </div>
    </>
  );
}

function Stop({ clock, busy, onSave, onBack }: { clock: Running; busy: boolean; onSave: (note: string) => void; onBack: () => void }) {
  const [note, setNote] = useState("");
  return (
    <form className="clock__form" onSubmit={(e) => (e.preventDefault(), onSave(note))}>
      <div className="clock__where"><b>Done at {clock.job}?</b></div>
      <Face clock={clock} />
      <label className="field"><span className="field__label">What did you get done? You can skip this</span><input className="input" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Framed the pantry wall" /></label>
      <div className="clock__acts">
        <button type="button" className="btn btn--soft" onClick={onBack} disabled={busy}>Keep going</button>
        <button type="submit" className="btn btn--primary clock__go" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save my hours"}</button>
      </div>
    </form>
  );
}

function Forgot({ clock, busy, onSave }: { clock: Running; busy: boolean; onSave: (at: string) => void }) {
  const day = dayInZone(new Date(clock.startedAt));
  const [time, setTime] = useState("16:30");
  return (
    <form className="clock__form" onSubmit={(e) => (e.preventDefault(), onSave(`${day} ${time}`))}>
      <h2>Did you forget to stop?</h2>
      <p>You started at {clock.job} on {fmtDay(day, { weekday: true })} at {fmtTime(clock.startedAt)}. When did you finish?</p>
      <label className="field"><span className="field__label">Finished at</span><input className="input clock__time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <div className="clock__acts"><button type="submit" className="btn btn--primary clock__go" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save my hours"}</button></div>
    </form>
  );
}
