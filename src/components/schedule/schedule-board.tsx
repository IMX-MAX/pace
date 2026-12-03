"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPhase, deletePhase, renamePhase, setPhaseStatus, updatePhaseDates, type PhaseStatus } from "@/app/actions/schedule";
import { type MenuEntry, useContextMenu } from "@/components/ui/context-menu";
import { useRunAction } from "@/components/ui/use-run-action";
import { addDays, daysBetween, fmtDay, toDay, todayString } from "@/lib/dates";
import { IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconEdit, IconPlus, IconTarget, IconTrash, IconChevronLeft, IconChevronRight } from "@/lib/icons";

export type BoardPhase = { id: string; name: string; startsOn: string | null; endsOn: string | null; status: PhaseStatus; waiting?: string };
export type BoardProject = { id: string; name: string; phases: BoardPhase[] };

const STATUS: { value: PhaseStatus; label: string; icon: typeof IconCircleDot }[] = [
  { value: "todo", label: "Not started", icon: IconCircleDashed },
  { value: "next", label: "Up next", icon: IconCircleDashed },
  { value: "active", label: "In progress", icon: IconCircleDot },
  { value: "done", label: "Done", icon: IconCircleCheckFilled },
];
export const PHASE_LABEL = Object.fromEntries(STATUS.map((s) => [s.value, s.label])) as Record<PhaseStatus, string>;

type Drag = { phase: string; mode: "move" | "start" | "end"; x0: number; s0: string; e0: string; moved: boolean };
type Draft = { project: string; from: string; to: string };
type Override = Record<string, { startsOn: string; endsOn: string }>;

const monday = (d: string) => addDays(d, -((toDay(d).getUTCDay() + 6) % 7));
const SPAN = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-CA", { month: "short", timeZone: "UTC" });

/**
 * A day-by-day board. When `editable`, drag a bar to move it, drag its edges to change dates,
 * drag across an empty lane (or the day header) to add a phase, and click a bar for status and more.
 */
export function ScheduleBoard({ projects, editable, linkJobs = false, dayWidth = 34 }: { projects: BoardProject[]; editable: boolean; linkJobs?: boolean; dayWidth?: number }) {
  const today = todayString();
  const run = useRunAction();
  const openMenu = useContextMenu();
  const [override, setOverride] = useState<Override>({});
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [offset, setOffset] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const dated = projects.flatMap((p) => p.phases).filter((p) => p.startsOn);
  const first = dated.reduce((m, p) => (p.startsOn! < m ? p.startsOn! : m), today);
  const last = dated.reduce((m, p) => ((p.endsOn ?? p.startsOn!) > m ? (p.endsOn ?? p.startsOn!) : m), today);
  const start = addDays(monday(addDays(first, -7)), offset * 7);
  const span = Math.max(42, Math.ceil((daysBetween(start, last) + 22) / 7) * 7);
  const days = useMemo(() => Array.from({ length: span }, (_, i) => addDays(start, i)), [start, span]);
  const col = (d: string) => daysBetween(start, d);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = Math.max(0, (daysBetween(start, today) - 3) * dayWidth);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only scroll to today on first paint
  }, []);

  const dates = (p: BoardPhase) => override[p.id] ?? { startsOn: p.startsOn ?? today, endsOn: p.endsOn ?? p.startsOn ?? today };

  function save(id: string, s: string, e: string) {
    setOverride((o) => ({ ...o, [id]: { startsOn: s, endsOn: e } }));
    void run(() => updatePhaseDates(id, s, e)).finally(() =>
      setOverride((o) => {
        const { [id]: _, ...rest } = o;
        return rest;
      }),
    );
  }

  function onBarDown(e: React.PointerEvent, p: BoardPhase, mode: Drag["mode"]) {
    if (!editable || e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const d = dates(p);
    setDrag({ phase: p.id, mode, x0: e.clientX, s0: d.startsOn, e0: d.endsOn, moved: false });
  }

  function onBarMove(e: React.PointerEvent) {
    if (!drag) return;
    const delta = Math.round((e.clientX - drag.x0) / dayWidth);
    if (!drag.moved && Math.abs(e.clientX - drag.x0) < 4) return;
    let s = drag.s0;
    let en = drag.e0;
    if (drag.mode === "move") (s = addDays(drag.s0, delta)), (en = addDays(drag.e0, delta));
    if (drag.mode === "start") s = addDays(drag.s0, delta) > drag.e0 ? drag.e0 : addDays(drag.s0, delta);
    if (drag.mode === "end") en = addDays(drag.e0, delta) < drag.s0 ? drag.s0 : addDays(drag.e0, delta);
    setDrag({ ...drag, moved: true });
    setOverride((o) => ({ ...o, [drag.phase]: { startsOn: s, endsOn: en } }));
  }

  function onBarUp(e: React.PointerEvent, p: BoardPhase) {
    if (!drag) return;
    const d = override[p.id];
    setDrag(null);
    if (drag.moved && d && (d.startsOn !== drag.s0 || d.endsOn !== drag.e0)) return save(p.id, d.startsOn, d.endsOn);
    if (!drag.moved) phaseMenu(e, p);
  }

  function phaseMenu(e: { clientX: number; clientY: number }, p: BoardPhase) {
    if (!editable) return;
    const d = dates(p);
    const items: MenuEntry[] = [
      { group: p.name },
      ...STATUS.map((s) => ({ label: s.label, icon: s.icon, disabled: s.value === p.status, hint: s.value === p.status ? "Current" : undefined, onSelect: () => run(() => setPhaseStatus(p.id, s.value)) })),
      "sep",
      { label: "Rename…", icon: IconEdit, onSelect: () => setRenaming(p) },
      { label: "Move a week later", icon: IconChevronRight, onSelect: () => save(p.id, addDays(d.startsOn, 7), addDays(d.endsOn, 7)) },
      { label: "Move a week earlier", icon: IconChevronLeft, onSelect: () => save(p.id, addDays(d.startsOn, -7), addDays(d.endsOn, -7)) },
      { label: "Add a day", icon: IconPlus, onSelect: () => save(p.id, d.startsOn, addDays(d.endsOn, 1)) },
      "sep",
      { label: "Remove phase", icon: IconTrash, danger: true, onSelect: () => run(() => deletePhase(p.id), { confirm: { title: `Remove “${p.name}”?`, body: "It comes off the schedule for you and your client.", confirmLabel: "Remove", tone: "danger" } }) },
    ];
    openMenu(e, items);
  }

  function onBarKey(e: React.KeyboardEvent, p: BoardPhase) {
    if (!editable) return;
    const d = dates(p);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (step) {
      e.preventDefault();
      if (e.shiftKey) return save(p.id, d.startsOn, addDays(d.endsOn, step) < d.startsOn ? d.startsOn : addDays(d.endsOn, step));
      return save(p.id, addDays(d.startsOn, step), addDays(d.endsOn, step));
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      phaseMenu({ clientX: r.left, clientY: r.bottom + 4 }, p);
    }
  }

  /* Drag across a lane to sketch a new phase. */
  const sketch = useRef<{ project: string; from: string } | null>(null);
  const [sketching, setSketching] = useState(false);
  function dayAt(e: React.PointerEvent, el: HTMLElement) {
    const x = e.clientX - el.getBoundingClientRect().left;
    return days[Math.max(0, Math.min(days.length - 1, Math.floor(x / dayWidth)))];
  }
  function onLaneDown(e: React.PointerEvent, project: string) {
    if (!editable || e.button !== 0 || (e.target as HTMLElement).closest(".sb-bar")) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const d = dayAt(e, el);
    sketch.current = { project, from: d };
    setSketching(true);
    setDraft({ project, from: d, to: d });
  }
  function onLaneMove(e: React.PointerEvent) {
    const s = sketch.current;
    if (!s) return;
    const d = dayAt(e, e.currentTarget as HTMLElement);
    setDraft({ project: s.project, from: d < s.from ? d : s.from, to: d < s.from ? s.from : d });
  }
  function onLaneUp() {
    sketch.current = null;
    setSketching(false);
  }

  const [renaming, setRenaming] = useState<BoardPhase | null>(null);
  const width = span * dayWidth;

  return (
    <div className="sb" style={{ "--dw": `${dayWidth}px` } as React.CSSProperties} data-editable={editable ? "" : undefined}>
      <div className="sb__nav">
        <button type="button" className="btn btn--ghost btn--xs" onClick={() => setOffset((o) => o - 2)} aria-label="Earlier">
          <IconChevronLeft className="ti" size={14} aria-hidden />
        </button>
        <button
          type="button"
          className="btn btn--outline btn--xs"
          onClick={() => {
            setOffset(0);
            scroller.current?.scrollTo({ left: Math.max(0, (daysBetween(monday(addDays(first, -7)), today) - 3) * dayWidth), behavior: "smooth" });
          }}
        >
          <IconTarget className="ti" size={12} aria-hidden />
          Today
        </button>
        <button type="button" className="btn btn--ghost btn--xs" onClick={() => setOffset((o) => o + 2)} aria-label="Later">
          <IconChevronRight className="ti" size={14} aria-hidden />
        </button>
        <span className="spacer" />
        {editable && <span className="t-caption muted hide-sm">Drag on a row to add a phase · drag a bar to move it · drag its edges to change dates</span>}
      </div>
      <div className="sb__grid">
        <div className="sb__labels">
          <div className="sb__corner" />
          {projects.map((p) => (
            <Fragment key={p.id}>
              {projects.length > 1 && (
                <div className="sb__label sb__label--job">
                  {linkJobs ? <Link href={`/app/projects/${p.id}?tab=schedule`} className="truncate">{p.name}</Link> : <span className="truncate">{p.name}</span>}
                </div>
              )}
              {p.phases.map((ph) => (
                <div key={ph.id} className="sb__label" data-s={ph.status}>
                  <span className="sb__dot" />
                  <span className="sb__label-text">
                    <span className="sb__name truncate">{ph.name}</span>
                    {ph.startsOn && (
                      <span className="sb__dates truncate">
                        {SPAN.format(new Date(`${ph.startsOn}T00:00:00Z`))}
                        {ph.endsOn && ph.endsOn !== ph.startsOn ? ` – ${SPAN.format(new Date(`${ph.endsOn}T00:00:00Z`))}` : ""}
                      </span>
                    )}
                  </span>
                </div>
              ))}
              {editable && <div className="sb__label sb__label--add">+ New phase</div>}
            </Fragment>
          ))}
        </div>
        <div className="sb__scroll" ref={scroller}>
          <div className="sb__canvas" style={{ width }}>
            <div className="sb__head">
              {days.map((d, i) => {
                const dt = toDay(d);
                const monthStart = dt.getUTCDate() === 1 || i === 0;
                return (
                  <div key={d} className="sb__day" data-weekend={dt.getUTCDay() % 6 === 0 ? "" : undefined} data-today={d === today ? "" : undefined}>
                    {monthStart && <span className="sb__month">{MONTH.format(dt)}</span>}
                    <span className="sb__num">{dt.getUTCDate()}</span>
                  </div>
                );
              })}
            </div>
            <div className="sb__body" style={{ backgroundSize: `${dayWidth * 7}px 100%`, backgroundPositionX: 0 }}>
              <span className="sb__today" style={{ left: col(today) * dayWidth + dayWidth / 2 }} />
              {projects.map((p) => (
                <Fragment key={p.id}>
                  {projects.length > 1 && <div className="sb__lane sb__lane--job" />}
                  {p.phases.map((ph) => {
                    const d = dates(ph);
                    const left = col(d.startsOn) * dayWidth;
                    const w = (daysBetween(d.startsOn, d.endsOn) + 1) * dayWidth;
                    const hidden = !ph.startsOn && !override[ph.id];
                    return (
                      <div key={ph.id} className="sb__lane" onPointerDown={(e) => onLaneDown(e, p.id)} onPointerMove={onLaneMove} onPointerUp={onLaneUp}>
                        {!hidden && (
                          <span
                            className="sb-bar"
                            data-s={ph.waiting ? "blocked" : ph.status}
                            data-drag={drag?.phase === ph.id && drag.moved ? "" : undefined}
                            style={{ left, width: w - 4 }}
                            tabIndex={0}
                            role={editable ? "button" : undefined}
                            aria-label={`${ph.name}, ${PHASE_LABEL[ph.status]}, ${fmtDay(d.startsOn)} to ${fmtDay(d.endsOn)}`}
                            data-tip={`${fmtDay(d.startsOn)} – ${fmtDay(d.endsOn)} · ${daysBetween(d.startsOn, d.endsOn) + 1} day${d.startsOn === d.endsOn ? "" : "s"}`}
                            onPointerDown={(e) => onBarDown(e, ph, "move")}
                            onPointerMove={onBarMove}
                            onPointerUp={(e) => onBarUp(e, ph)}
                            onPointerCancel={() => setDrag(null)}
                            onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), phaseMenu(e, ph))}
                            onKeyDown={(e) => onBarKey(e, ph)}
                          >
                            {editable && <span className="sb-bar__h sb-bar__h--l" onPointerDown={(e) => onBarDown(e, ph, "start")} />}
                            <span className="sb-bar__text">{ph.waiting ? `Waiting: ${ph.waiting}` : ph.name}</span>
                            {editable && <span className="sb-bar__h sb-bar__h--r" onPointerDown={(e) => onBarDown(e, ph, "end")} />}
                          </span>
                        )}
                      </div>
                    );
                  })}
                  {editable && (
                    <div className="sb__lane sb__lane--add" onPointerDown={(e) => onLaneDown(e, p.id)} onPointerMove={onLaneMove} onPointerUp={onLaneUp}>
                      {draft?.project === p.id && <span className="sb-bar sb-bar--draft" style={{ left: col(draft.from) * dayWidth, width: (daysBetween(draft.from, draft.to) + 1) * dayWidth - 4 }} />}
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
      {draft && !sketching && (
        <PhaseSheet
          title="New phase"
          sub={`${fmtDay(draft.from)} – ${fmtDay(draft.to)} · ${daysBetween(draft.from, draft.to) + 1} days`}
          submit="Add phase"
          onCancel={() => setDraft(null)}
          onSubmit={async (name) => {
            if (await run(() => createPhase(draft.project, { name, startsOn: draft.from, endsOn: draft.to }))) setDraft(null);
          }}
        />
      )}
      {renaming && (
        <PhaseSheet
          title="Rename phase"
          initial={renaming.name}
          submit="Save"
          onCancel={() => setRenaming(null)}
          onSubmit={async (name) => {
            if (await run(() => renamePhase(renaming.id, name))) setRenaming(null);
          }}
        />
      )}
    </div>
  );
}

const SUGGEST = ["Demolition", "Framing", "Rough-in", "Drywall", "Tile", "Cabinets", "Paint", "Final walkthrough"];

/** The small panel that names a sketched phase. */
function PhaseSheet({ title, sub, initial = "", submit, onCancel, onSubmit }: { title: string; sub?: string; initial?: string; submit: string; onCancel: () => void; onSubmit: (name: string) => Promise<void> }) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => input.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);
  async function go(n = name) {
    if (!n.trim() || busy) return;
    setBusy(true);
    await onSubmit(n);
    setBusy(false);
  }
  return (
    <form className="sb-sheet" onSubmit={(e) => (e.preventDefault(), void go())}>
      <div className="sb-sheet__head">
        <b>{title}</b>
        {sub && <span className="t-caption muted">{sub}</span>}
      </div>
      <input ref={input} className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Phase name, e.g. Tile" maxLength={80} aria-label="Phase name" />
      {!initial && (
        <div className="sb-sheet__chips">
          {SUGGEST.map((s) => (
            <button key={s} type="button" className="chip" onClick={() => void go(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="dialog__footer">
        <button type="button" className="btn btn--outline btn--sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary btn--sm" disabled={!name.trim() || busy}>
          {busy ? "Saving…" : submit}
        </button>
      </div>
    </form>
  );
}
