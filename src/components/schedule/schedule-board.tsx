"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { changePhases, createPhase, deletePhase, setPhaseStatus, shiftPhases, updatePhase, updatePhaseDates, type PhaseStatus } from "@/app/actions/schedule";
import { type MenuEntry, useContextMenu } from "@/components/ui/context-menu";
import { DatePicker } from "@/components/ui/date-picker";
import { Segmented } from "@/components/ui/segmented";
import { useRunAction } from "@/components/ui/use-run-action";
import { useMove } from "./use-move";
import { addDays, daysBetween, fmtDay, toDay, todayString } from "@/lib/dates";
import { daysLate, lateLabel } from "@/lib/health";
import { IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconEdit, IconPlus, IconTarget, IconTrash, IconChevronLeft, IconChevronRight, IconArrowLeft, IconArrowRight, IconListCheck, IconChevronDown, IconX } from "@/lib/icons";

export type BoardPhase = { id: string; name: string; startsOn: string | null; endsOn: string | null; status: PhaseStatus; waiting?: string };
/** `live` marks a job in progress, the only kind whose phases can run late. */
export type BoardProject = { id: string; name: string; phases: BoardPhase[]; live?: boolean };

const STATUS: { value: PhaseStatus; label: string; icon: typeof IconCircleDot }[] = [
  { value: "todo", label: "Not started", icon: IconCircleDashed },
  { value: "next", label: "Up next", icon: IconCircleDashed },
  { value: "active", label: "In progress", icon: IconCircleDot },
  { value: "done", label: "Done", icon: IconCircleCheckFilled },
];
export const PHASE_LABEL = Object.fromEntries(STATUS.map((s) => [s.value, s.label])) as Record<PhaseStatus, string>;

/** `others` are the rest of a selection, which move along with the bar being dragged. */
type Drag = { phase: string; mode: "move" | "start" | "end"; x0: number; s0: string; e0: string; moved: boolean; others: { id: string; startsOn: string; endsOn: string }[] };
type Draft = { project: string; lane: string; from: string; to: string; at?: Point };
type Point = { x: number; y: number };
type Editing = { phase: BoardPhase; at?: Point };
type Zoom = "days" | "weeks" | "months";
type Override = Record<string, { startsOn: string; endsOn: string }>;

const monday = (d: string) => addDays(d, -((toDay(d).getUTCDay() + 6) % 7));
const SPAN = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-CA", { month: "short", timeZone: "UTC" });
const ZOOM: Record<Zoom, { width: number; minDays: number; step: number }> = {
  days: { width: 34, minDays: 42, step: 7 },
  weeks: { width: 16, minDays: 84, step: 28 },
  months: { width: 6, minDays: 210, step: 91 },
};

/**
 * A day-by-day board. When `editable`, drag a bar to move it, drag its edges to change dates,
 * drag across an empty lane to add a phase, drag up or down past a line to select several, and click a bar for status and more.
 */
export function ScheduleBoard({ projects, editable, linkJobs = false, shadeWeekends = false }: { projects: BoardProject[]; editable: boolean; linkJobs?: boolean; shadeWeekends?: boolean }) {
  const today = todayString();
  const run = useRunAction();
  const move = useMove();
  const openMenu = useContextMenu();
  const [override, setOverride] = useState<Override>({});
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [zoom, setZoom] = useState<Zoom>("days");
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const dayWidth = ZOOM[zoom].width;
  const scroller = useRef<HTMLDivElement>(null);

  const dated = projects.flatMap((p) => p.phases).filter((p) => p.startsOn);
  const first = dated.reduce((m, p) => (p.startsOn! < m ? p.startsOn! : m), today);
  const last = dated.reduce((m, p) => ((p.endsOn ?? p.startsOn!) > m ? (p.endsOn ?? p.startsOn!) : m), today);
  const start = monday(addDays(first, -14));
  const span = Math.ceil(Math.max(ZOOM[zoom].minDays, daysBetween(start, last) + 35) / 7) * 7;
  const days = Array.from({ length: span }, (_, i) => addDays(start, i));
  const col = (d: string) => daysBetween(start, d);
  /* Open where the work is: the oldest unfinished phase, or today when everything is on track. */
  const open = dated.filter((p) => p.status !== "done").reduce((m, p) => (p.startsOn! < m ? p.startsOn! : m), today);

  const scrollToDay = (d: string, behavior: ScrollBehavior = "smooth", width = dayWidth) => scroller.current?.scrollTo({ left: Math.max(0, (daysBetween(start, d) - 2) * width), behavior });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    // Pick the closest zoom that shows both the oldest open work and the coming two weeks.
    const need = daysBetween(open, today) + 14;
    const fit: Zoom = need * ZOOM.days.width <= el.clientWidth ? "days" : need * ZOOM.weeks.width <= el.clientWidth ? "weeks" : "months";
    const raf = requestAnimationFrame(() => {
      setZoom(fit);
      requestAnimationFrame(() => scrollToDay(open, "instant", ZOOM[fit].width));
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on first paint
  }, []);

  function changeZoom(next: Zoom) {
    const el = scroller.current;
    // Keep the same date under the left edge when the scale changes.
    const at = el ? el.scrollLeft / dayWidth : 0;
    setZoom(next);
    requestAnimationFrame(() => el?.scrollTo({ left: at * ZOOM[next].width }));
  }

  /* Each month's span of days, for the header row. */
  const months = days.reduce<{ key: string; label: string; days: number }[]>((out, d) => {
    const key = d.slice(0, 7);
    if (out.at(-1)?.key === key) out.at(-1)!.days++;
    else out.push({ key, label: `${MONTH.format(toDay(d))}${d.slice(5, 7) === "01" ? ` ${d.slice(0, 4)}` : ""}`, days: 1 });
    return out;
  }, []);

  const dates = (p: BoardPhase) => override[p.id] ?? { startsOn: p.startsOn ?? today, endsOn: p.endsOn ?? p.startsOn ?? today };

  const picked = editable ? projects.flatMap((p) => p.phases).filter((p) => chosen.has(p.id)) : [];
  const clear = () => setChosen(new Set());
  const toggle = (id: string) =>
    setChosen((c) => {
      const next = new Set(c);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const several = `${picked.length} ${picked.length === 1 ? "phase" : "phases"}`;

  function movePicked(by: number) {
    const ids = picked.filter((p) => p.startsOn).map((p) => p.id);
    if (!ids.length || !by) return;
    setOverride((o) => ({ ...o, ...Object.fromEntries(picked.filter((p) => p.startsOn).map((p) => [p.id, { startsOn: addDays(p.startsOn!, by), endsOn: addDays(p.endsOn ?? p.startsOn!, by) }])) }));
    void move(() => changePhases(ids, { by })).finally(() => setOverride((o) => Object.fromEntries(Object.entries(o).filter(([id]) => !ids.includes(id)))));
  }
  const removePicked = () =>
    run(() => changePhases(picked.map((p) => p.id), { remove: true }), {
      confirm: { title: `Delete ${several}?`, body: `${picked.length > 4 ? `${picked.slice(0, 3).map((p) => p.name).join(", ")} and ${picked.length - 3} more come` : `${picked.map((p) => p.name).join(", ")} ${picked.length === 1 ? "comes" : "come"}`} off the schedule for you and your client.`, confirmLabel: "Delete", tone: "danger" },
      after: clear,
    });
  const markPicked = (status: "todo" | "done") => run(() => changePhases(picked.map((p) => p.id), { status }), { after: clear });

  const removeNow = useRef(removePicked);
  useEffect(() => {
    removeNow.current = removePicked;
  });
  const choosing = picked.length > 0;
  useEffect(() => {
    if (!choosing) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || document.querySelector(".dialog[data-open], .menu[data-open], .sb-sheet, .asst[data-open]")) return;
      if (e.key === "Escape") setChosen(new Set());
      if (e.key === "Delete" || e.key === "Backspace") (e.preventDefault(), void removeNow.current());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choosing]);

  /* Dragging up or down past a line selects every phase from where it started to where the pointer is. */
  const body = useRef<HTMLDivElement>(null);
  const sweep = useRef<{ from: number; y: number; keep: Set<string>; raf: number } | null>(null);
  const lanes = () => Array.from(body.current?.querySelectorAll<HTMLElement>(".sb__lane") ?? []);
  function laneAt(y: number) {
    const all = lanes();
    const at = all.findIndex((l) => y < l.getBoundingClientRect().bottom);
    return at < 0 ? all.length - 1 : at;
  }
  function sweepTo(y: number) {
    const s = sweep.current;
    if (!s) return;
    s.y = y;
    const to = laneAt(y);
    const ids = lanes().slice(Math.min(s.from, to), Math.max(s.from, to) + 1).flatMap((l) => (l.dataset.phase ? [l.dataset.phase] : []));
    setChosen(new Set([...s.keep, ...ids]));
  }
  function startSweep(from: number, y: number, add: boolean) {
    sweep.current = { from, y, keep: new Set(add ? chosen : []), raf: 0 };
    let box = body.current?.parentElement ?? null;
    while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    // Near the top or bottom edge the page scrolls along, so a long schedule can be selected in one go.
    const edge = () => {
      const s = sweep.current;
      if (!s) return;
      const r = box?.getBoundingClientRect();
      const by = !r ? 0 : s.y < r.top + 80 ? -9 : s.y > r.bottom - 48 ? 9 : 0;
      if (by) (box!.scrollBy(0, by), sweepTo(s.y));
      s.raf = requestAnimationFrame(edge);
    };
    sweep.current.raf = requestAnimationFrame(edge);
    sweepTo(y);
  }
  function endSweep() {
    if (sweep.current) cancelAnimationFrame(sweep.current.raf);
    sweep.current = null;
  }
  useEffect(() => endSweep, []);

  /** The names on the left can be dragged over too. The click that ends the drag isn't a click on a phase. */
  const swept = useRef(false);
  function onLabelsDown(e: React.PointerEvent) {
    swept.current = false;
    if (!editable || e.button !== 0 || e.pointerType === "touch") return;
    const from = laneAt(e.clientY);
    const add = e.shiftKey;
    const onMove = (ev: PointerEvent) => {
      if (sweep.current) return sweepTo(ev.clientY);
      if (laneAt(ev.clientY) === from) return;
      swept.current = true;
      startSweep(from, ev.clientY, add);
    };
    const stop = () => {
      endSweep();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  function save(id: string, s: string, e: string) {
    setOverride((o) => ({ ...o, [id]: { startsOn: s, endsOn: e } }));
    void move(() => updatePhaseDates(id, s, e)).finally(() =>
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
    setDrag({ phase: p.id, mode, x0: e.clientX, s0: d.startsOn, e0: d.endsOn, moved: false, others: mode === "move" && chosen.has(p.id) ? picked.filter((x) => x.id !== p.id && x.startsOn).map((x) => ({ id: x.id, ...dates(x) })) : [] });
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
    setOverride((o) => ({ ...o, [drag.phase]: { startsOn: s, endsOn: en }, ...Object.fromEntries(drag.others.map((x) => [x.id, { startsOn: addDays(x.startsOn, delta), endsOn: addDays(x.endsOn, delta) }])) }));
  }

  function onBarUp(e: React.PointerEvent, p: BoardPhase) {
    if (!drag) return;
    const d = override[p.id];
    setDrag(null);
    if (drag.moved && d && (d.startsOn !== drag.s0 || d.endsOn !== drag.e0)) return drag.others.length ? movePicked(daysBetween(drag.s0, d.startsOn)) : save(p.id, d.startsOn, d.endsOn);
    if (!drag.moved) press(e, p);
  }

  /** With a selection going, or Shift or Ctrl held, a click adds or takes away a phase. */
  function press(e: { clientX: number; clientY: number; shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }, p: BoardPhase) {
    if (choosing || e.shiftKey || e.metaKey || e.ctrlKey) toggle(p.id);
    else phaseMenu(e, p);
  }

  function phaseMenu(e: { clientX: number; clientY: number }, p: BoardPhase) {
    if (!editable) return;
    const d = dates(p);
    const length = daysBetween(d.startsOn, d.endsOn);
    const items: MenuEntry[] = [
      { group: p.name },
      ...STATUS.map((s) => ({ label: s.label, icon: s.icon, disabled: s.value === p.status, hint: s.value === p.status ? "Current" : undefined, onSelect: () => run(() => setPhaseStatus(p.id, s.value)) })),
      "sep",
      { label: chosen.has(p.id) ? "Take out of the selection" : "Select, then pick more", icon: IconListCheck, onSelect: () => toggle(p.id) },
      { label: "Edit name and dates…", icon: IconEdit, onSelect: () => setEditing({ phase: p, at: { x: e.clientX, y: e.clientY } }) },
      ...(p.status !== "done" && d.startsOn !== today ? [{ label: "Move to start today", icon: IconTarget, onSelect: () => save(p.id, today, addDays(today, length)) }] : []),
      { group: "Running behind?" },
      { label: "Push this and later phases 1 day", icon: IconArrowRight, onSelect: () => move(() => shiftPhases(p.id, 1)) },
      { label: "Push this and later phases 1 week", icon: IconChevronRight, onSelect: () => move(() => shiftPhases(p.id, 7)) },
      { label: "Pull them in 1 week", icon: IconChevronLeft, onSelect: () => move(() => shiftPhases(p.id, -7)) },
      "sep",
      { label: "Remove phase", icon: IconTrash, danger: true, onSelect: () => run(() => deletePhase(p.id), { confirm: { title: `Remove “${p.name}”?`, body: "It comes off the schedule for you and your client.", confirmLabel: "Remove", tone: "danger" } }) },
    ];
    openMenu(e, items);
  }

  /** Clicking a phase's name brings its bar into view, wherever the board is scrolled. */
  function reveal(e: React.MouseEvent, p: BoardPhase) {
    if (editable && (choosing || e.shiftKey || e.metaKey || e.ctrlKey)) return toggle(p.id);
    const d = dates(p);
    if (!editable) return scrollToDay(d.startsOn);
    // Scrolling closes a menu, so the board gets there first.
    const at = { clientX: e.clientX, clientY: e.clientY };
    scrollToDay(d.startsOn, "instant");
    requestAnimationFrame(() => requestAnimationFrame(() => phaseMenu(at, p)));
  }

  /** "+ New phase": no dragging needed, which also makes it work on a phone. */
  function addTo(project: BoardProject, e: React.MouseEvent) {
    const lastEnd = project.phases.reduce((m, p) => ((p.endsOn ?? "") > m ? p.endsOn! : m), "");
    const from = lastEnd && lastEnd >= today ? addDays(lastEnd, 1) : today;
    setDraft({ project: project.id, lane: "add", from, to: addDays(from, 4), at: { x: e.clientX, y: e.clientY } });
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
  const sketch = useRef<{ project: string; lane: string; from: string; row: number; add: boolean } | null>(null);
  const [sketching, setSketching] = useState(false);
  function dayAt(e: React.PointerEvent, el: HTMLElement) {
    const x = e.clientX - el.getBoundingClientRect().left;
    return days[Math.max(0, Math.min(days.length - 1, Math.floor(x / dayWidth)))];
  }
  function onLaneDown(e: React.PointerEvent, project: string, lane: string) {
    // Touch scrolls the board; "+ New phase" adds there instead.
    if (!editable || e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest(".sb-bar")) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const d = dayAt(e, el);
    sketch.current = { project, lane, from: d, row: laneAt(e.clientY), add: e.shiftKey };
    // With a selection showing, a click on empty space lets go of it.
    if (choosing && !e.shiftKey) return clear();
    if (e.shiftKey) return;
    setSketching(true);
    setDraft({ project, lane, from: d, to: d });
  }
  function onLaneMove(e: React.PointerEvent) {
    const s = sketch.current;
    if (sweep.current) return sweepTo(e.clientY);
    if (!s) return;
    if (laneAt(e.clientY) !== s.row) {
      setDraft(null);
      setSketching(false);
      return startSweep(s.row, e.clientY, s.add);
    }
    if (!sketching) return;
    const d = dayAt(e, e.currentTarget as HTMLElement);
    setDraft({ project: s.project, lane: s.lane, from: d < s.from ? d : s.from, to: d < s.from ? s.from : d });
  }
  function onLaneUp(e: React.PointerEvent) {
    const at = { x: e.clientX, y: e.clientY };
    if (sketch.current && !sweep.current) setDraft((d) => d && { ...d, at });
    endSweep();
    sketch.current = null;
    setSketching(false);
  }

  const [editing, setEditing] = useState<Editing | null>(null);
  const width = span * dayWidth;

  return (
    <div className="sb" style={{ "--dw": `${dayWidth}px` } as React.CSSProperties} data-editable={editable ? "" : undefined}>
      {choosing && (
        <div className="sb__nav sb__chosen" role="toolbar" aria-label="Selected phases">
          <b role="status">{several} selected</b>
          <span className="spacer" />
          <button type="button" className="btn btn--outline btn--xs" onClick={(e) => openMenu(e, [{ label: "Done", icon: IconCircleCheckFilled, onSelect: () => markPicked("done") }, { label: "Not started", icon: IconCircleDashed, onSelect: () => markPicked("todo") }])}>Status<IconChevronDown className="ti" size={12} aria-hidden /></button>
          <button type="button" className="btn btn--outline btn--xs" onClick={(e) => openMenu(e, [{ label: "1 day later", icon: IconArrowRight, onSelect: () => movePicked(1) }, { label: "1 week later", icon: IconChevronRight, onSelect: () => movePicked(7) }, "sep", { label: "1 day earlier", icon: IconArrowLeft, onSelect: () => movePicked(-1) }, { label: "1 week earlier", icon: IconChevronLeft, onSelect: () => movePicked(-7) }])}>Move<IconChevronDown className="ti" size={12} aria-hidden /></button>
          <button type="button" className="btn btn--danger btn--xs" onClick={() => void removePicked()}><IconTrash className="ti" size={12} aria-hidden />Delete</button>
          <button type="button" className="icon-btn" aria-label="Clear the selection" onClick={clear}><IconX className="ti" size={16} aria-hidden /></button>
        </div>
      )}
      <div className="sb__nav" hidden={choosing}>
        <button type="button" className="icon-btn" onClick={() => scroller.current?.scrollBy({ left: -ZOOM[zoom].step * dayWidth, behavior: "smooth" })} aria-label="Earlier">
          <IconChevronLeft className="ti" size={16} aria-hidden />
        </button>
        <button type="button" className="btn btn--outline btn--xs" onClick={() => scrollToDay(today)}>
          <IconTarget className="ti" size={12} aria-hidden />
          Today
        </button>
        <button type="button" className="icon-btn" onClick={() => scroller.current?.scrollBy({ left: ZOOM[zoom].step * dayWidth, behavior: "smooth" })} aria-label="Later">
          <IconChevronRight className="ti" size={16} aria-hidden />
        </button>
        <Segmented label="Zoom" value={zoom} onChange={changeZoom} options={[{ value: "days", label: "Days" }, { value: "weeks", label: "Weeks" }, { value: "months", label: "Months" }]} />
        <span className="spacer" />
        {editable && <span className="t-caption muted sb__hint">Click a bar for status and more · drag past a line to select several</span>}
      </div>
      <div className="sb__grid">
        <div className="sb__labels" onPointerDown={onLabelsDown} onClickCapture={(e) => { if (swept.current) (swept.current = false, e.stopPropagation(), e.preventDefault()); }}>
          <div className="sb__corner" />
          {projects.map((p) => {
            const shut = closed.has(p.id);
            return (
              <Fragment key={p.id}>
                {projects.length > 1 && (
                  <div className="sb__label sb__label--job">
                    <button type="button" className="sb__fold" aria-expanded={!shut} aria-label={`${shut ? "Show" : "Hide"} phases for ${p.name}`} onClick={() => setClosed((c) => { const n = new Set(c); if (!n.delete(p.id)) n.add(p.id); return n; })}>
                      <IconChevronDown className="ti" size={12} aria-hidden />
                    </button>
                    {linkJobs ? <Link href={`/app/projects/${p.id}?tab=schedule`} className="truncate">{p.name}</Link> : <span className="truncate">{p.name}</span>}
                  </div>
                )}
                {!shut && p.phases.map((ph) => {
                  const late = p.live ? daysLate({ status: ph.status, endsOn: dates(ph).endsOn }, today) : 0;
                  return (
                    <button key={ph.id} type="button" className="sb__label sb__label--phase" data-s={ph.status} data-chosen={chosen.has(ph.id) ? "" : undefined} onClick={(e) => reveal(e, ph)}>
                      <span className="sb__dot" />
                      <span className="sb__label-text">
                        <span className="sb__name truncate">{ph.name}</span>
                        {ph.startsOn && (
                          <span className="sb__dates truncate">
                            {late > 0 && <b className="sb__late">{lateLabel(late)} · </b>}
                            {SPAN.format(new Date(`${ph.startsOn}T00:00:00Z`))}
                            {ph.endsOn && ph.endsOn !== ph.startsOn ? ` – ${SPAN.format(new Date(`${ph.endsOn}T00:00:00Z`))}` : ""}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
                {!shut && editable && (
                  <button type="button" className="sb__label sb__label--add" onClick={(e) => addTo(p, e)}>
                    <IconPlus className="ti" size={12} aria-hidden />
                    New phase
                  </button>
                )}
              </Fragment>
            );
          })}
        </div>
        <div className="sb__scroll" ref={scroller}>
          <div className="sb__canvas" style={{ width }}>
            <div className="sb__head">
              <div className="sb__months">
                {months.map((m) => (
                  <div key={m.key} className="sb__month-cell" style={{ width: m.days * dayWidth }}>
                    <span>{m.days * dayWidth > 44 ? m.label : ""}</span>
                  </div>
                ))}
              </div>
              <div className="sb__days">
                {days.map((d) => {
                  const dt = toDay(d);
                  const show = zoom === "days" || (zoom === "weeks" && dt.getUTCDay() === 1);
                  return (
                    <div key={d} className="sb__day" data-weekend={dt.getUTCDay() % 6 === 0 ? "" : undefined} data-today={d === today ? "" : undefined}>
                      {show && <span className="sb__num">{dt.getUTCDate()}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div ref={body} className="sb__body" style={{ backgroundSize: `${dayWidth * 7}px 100%`, backgroundPositionX: 0 }}>
              {/* The canvas starts on a Monday, so each week's last two days are the weekend. */}
              {shadeWeekends && <span className="sb__weekends" aria-hidden style={{ backgroundImage: `repeating-linear-gradient(90deg, transparent 0 ${dayWidth * 5}px, var(--well) ${dayWidth * 5}px ${dayWidth * 7}px)` }} />}
              <span className="sb__today" style={{ left: col(today) * dayWidth + dayWidth / 2 }} />
              {projects.map((p) => {
                const shut = closed.has(p.id);
                const dated = p.phases.filter((ph) => ph.startsOn).map(dates);
                const from = dated.reduce((m, d) => (!m || d.startsOn < m ? d.startsOn : m), "");
                const to = dated.reduce((m, d) => (d.endsOn > m ? d.endsOn : m), "");
                const ghost = (lane: string) =>
                  draft?.project === p.id && draft.lane === lane && <span className="sb-bar sb-bar--draft" style={{ left: col(draft.from) * dayWidth, width: Math.max(6, (daysBetween(draft.from, draft.to) + 1) * dayWidth - 4) }} />;
                return (
                  <Fragment key={p.id}>
                    {projects.length > 1 && (
                      <div className="sb__lane sb__lane--job">
                        {from && <span className="sb__summary" style={{ left: col(from) * dayWidth, width: (daysBetween(from, to) + 1) * dayWidth - 4 }} />}
                      </div>
                    )}
                    {!shut && p.phases.map((ph) => {
                      const d = dates(ph);
                      const left = col(d.startsOn) * dayWidth;
                      const w = (daysBetween(d.startsOn, d.endsOn) + 1) * dayWidth;
                      const hidden = !ph.startsOn && !override[ph.id];
                      const late = p.live ? daysLate({ status: ph.status, endsOn: d.endsOn }, today) : 0;
                      return (
                        <div key={ph.id} className="sb__lane" data-phase={ph.id} data-chosen={chosen.has(ph.id) ? "" : undefined} onPointerDown={(e) => onLaneDown(e, p.id, ph.id)} onPointerMove={onLaneMove} onPointerUp={onLaneUp} onPointerCancel={onLaneUp}>
                          {!hidden && (
                            <span
                              className="sb-bar"
                              data-s={ph.waiting ? "blocked" : ph.status}
                              data-late={late ? "" : undefined}
                              data-drag={drag?.moved && (drag.phase === ph.id || drag.others.some((x) => x.id === ph.id)) ? "" : undefined}
                              style={{ left, width: Math.max(6, w - 4) }}
                              tabIndex={0}
                              role={editable ? "button" : undefined}
                              aria-label={`${ph.name}, ${PHASE_LABEL[ph.status]}${late ? `, ${lateLabel(late)}` : ""}, ${fmtDay(d.startsOn)} to ${fmtDay(d.endsOn)}`}
                              data-tip={`${ph.name} · ${fmtDay(d.startsOn)} – ${fmtDay(d.endsOn)}${late ? ` · ${lateLabel(late)}` : ""}`}
                              onPointerDown={(e) => onBarDown(e, ph, "move")}
                              onPointerMove={onBarMove}
                              onPointerUp={(e) => onBarUp(e, ph)}
                              onPointerCancel={() => setDrag(null)}
                              onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), phaseMenu(e, ph))}
                              onKeyDown={(e) => onBarKey(e, ph)}
                            >
                              {editable && <span className="sb-bar__h sb-bar__h--l" onPointerDown={(e) => onBarDown(e, ph, "start")} />}
                              <span className="sb-bar__text">{w > 40 ? (ph.waiting ? `Waiting: ${ph.waiting}` : ph.name) : ""}</span>
                              {editable && <span className="sb-bar__h sb-bar__h--r" onPointerDown={(e) => onBarDown(e, ph, "end")} />}
                            </span>
                          )}
                          {ghost(ph.id)}
                        </div>
                      );
                    })}
                    {!shut && editable && (
                      <div className="sb__lane sb__lane--add" onPointerDown={(e) => onLaneDown(e, p.id, "add")} onPointerMove={onLaneMove} onPointerUp={onLaneUp}>
                        {ghost("add")}
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {draft && !sketching && (
        <PhaseSheet
          key={`${draft.project}-${draft.from}-${draft.to}`}
          title="New phase"
          sub={projects.length > 1 ? projects.find((p) => p.id === draft.project)?.name : undefined}
          at={draft.at}
          initial={{ name: "", startsOn: draft.from, endsOn: draft.to }}
          suggest={SUGGEST.filter((s) => !projects.find((p) => p.id === draft.project)?.phases.some((p) => p.name.toLowerCase() === s.toLowerCase()))}
          submit="Add phase"
          onDates={(from, to) => setDraft((d) => d && { ...d, from, to })}
          onCancel={() => setDraft(null)}
          onSubmit={async (v) => {
            if (await run(() => createPhase(draft.project, v))) setDraft(null);
          }}
        />
      )}
      {editing && (
        <PhaseSheet
          key={editing.phase.id}
          title="Edit phase"
          at={editing.at}
          initial={{ name: editing.phase.name, ...dates(editing.phase) }}
          submit="Save"
          onCancel={() => setEditing(null)}
          onSubmit={async (v) => {
            if (await move(() => updatePhase(editing.phase.id, v))) setEditing(null);
          }}
        />
      )}
    </div>
  );
}

const SUGGEST = ["Demolition", "Framing", "Rough-in", "Drywall", "Tile", "Cabinets", "Paint", "Final walkthrough"];
type PhaseValues = { name: string; startsOn: string; endsOn: string };

/** Name and dates for one phase, opened next to wherever you clicked (along the bottom on a phone). */
function PhaseSheet({ title, sub, at, initial, suggest = [], submit, onDates, onCancel, onSubmit }: {
  title: string;
  sub?: string;
  at?: Point;
  initial: PhaseValues;
  suggest?: string[];
  submit: string;
  onDates?: (from: string, to: string) => void;
  onCancel: () => void;
  onSubmit: (v: PhaseValues) => Promise<void>;
}) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const days = daysBetween(v.startsOn, v.endsOn) + 1;
  useEffect(() => {
    const t = window.setTimeout(() => input.current?.focus({ preventScroll: true }), 30);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".menu[data-open]") && onCancel();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);
  function setDates(startsOn: string, endsOn: string) {
    setV((x) => ({ ...x, startsOn, endsOn }));
    onDates?.(startsOn, endsOn);
  }
  async function go(name = v.name) {
    if (!name.trim() || busy) return;
    setBusy(true);
    await onSubmit({ ...v, name });
    setBusy(false);
  }
  const place = at && { left: Math.max(12, Math.min(at.x - 40, window.innerWidth - 372)), top: Math.max(12, Math.min(at.y + 16, window.innerHeight - 340)), right: "auto", bottom: "auto" };
  return createPortal(
    <form className="sb-sheet" style={place} onSubmit={(e) => (e.preventDefault(), void go())} aria-label={title}>
      <div className="sb-sheet__head">
        <div style={{ minWidth: 0 }}>
          <b>{title}</b>
          <span className="t-caption muted truncate">{[sub, `${days} day${days === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span>
        </div>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onCancel}><IconX className="ti" size={16} aria-hidden /></button>
      </div>
      <input ref={input} className="input" value={v.name} onChange={(e) => setV((x) => ({ ...x, name: e.target.value }))} placeholder="Phase name, e.g. Tile" maxLength={80} aria-label="Phase name" />
      {suggest.length > 0 && (
        <div className="sb-sheet__chips">
          {suggest.map((s) => (
            <button key={s} type="button" className="chip" onClick={() => void go(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="sb-sheet__dates">
        <DatePicker value={v.startsOn} required aria-label="Starts" onChange={(d) => setDates(d, d > v.endsOn ? addDays(d, Math.max(0, days - 1)) : v.endsOn)} />
        <DatePicker value={v.endsOn} required min={v.startsOn} aria-label="Ends" onChange={(d) => setDates(v.startsOn, d)} />
      </div>
      <div className="dialog__footer">
        <button type="button" className="btn btn--outline btn--sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary btn--sm" disabled={!v.name.trim() || busy}>
          {busy ? "Saving…" : submit}
        </button>
      </div>
    </form>,
    document.body,
  );
}
