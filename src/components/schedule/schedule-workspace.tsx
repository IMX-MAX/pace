"use client";

import Link from "next/link";
import { useMemo } from "react";
import { createPhase, deletePhase, setPhaseStatus, shiftPhases, updatePhase, updatePhaseDates, type PhaseStatus } from "@/app/actions/schedule";
import { type Choice, type Column, DataGrid } from "@/components/app/grid/data-grid";
import { ViewTabs, WorkView } from "@/components/app/grid/work-view";
import { EmptyArt } from "@/components/art/empty-art";
import type { MenuEntry } from "@/components/ui/context-menu";
import { useRunAction } from "@/components/ui/use-run-action";
import { addDays, daysBetween, todayString } from "@/lib/dates";
import { daysLate, lateLabel } from "@/lib/health";
import { IconArrowRight, IconCalendar, IconChevronLeft, IconChevronRight, IconPlus, IconTable, IconTimeline, IconTrash } from "@/lib/icons";
import { useStored } from "@/lib/use-stored";
import { type BoardPhase, type BoardProject, ScheduleBoard } from "./schedule-board";
import { useMove } from "./use-move";

type View = "timeline" | "table";
type PhaseRow = BoardPhase & { job: string; late: number };

const STATUS: Choice[] = [
  { value: "active", label: "In progress", tone: "go" },
  { value: "next", label: "Up next", tone: "wait" },
  { value: "todo", label: "Not started", tone: "plain" },
  { value: "done", label: "Done", tone: "good" },
];
const TABS = [
  { value: "timeline" as const, label: "Timeline", icon: IconTimeline },
  { value: "table" as const, label: "Table", icon: IconTable },
];

const LEAD = { scene: "site" as const, info: "Every open job in one place. Drag it on the timeline, or edit it in the table." };

/** Every open job's phases, as a timeline to drag or a table to edit. */
export function ScheduleWorkspace({ projects, shadeWeekends }: { projects: BoardProject[]; shadeWeekends: boolean }) {
  const [view, setView] = useStored<View>("pace-schedule-view", "timeline");
  const run = useRunAction();
  const move = useMove();
  const today = todayString();
  const rows = useMemo<PhaseRow[]>(() => projects.flatMap((p) => p.phases.map((ph) => ({ ...ph, job: p.id, late: p.live ? daysLate(ph, today) : 0 }))), [projects, today]);
  const columns = useMemo<Column<PhaseRow>[]>(
    () => [
      { key: "name", label: "Phase", type: "text", width: 240, value: (p) => p.name, edit: (p, name) => (name ? move(() => updatePhase(p.id, { name, startsOn: p.startsOn ?? today, endsOn: p.endsOn ?? p.startsOn ?? today })) : Promise.resolve(false)) },
      { key: "job", label: "Job", type: "choice", quiet: true, width: 200, value: (p) => p.job, choices: projects.map((p) => ({ value: p.id, label: p.name })) },
      { key: "status", label: "Status", type: "choice", width: 156, value: (p) => p.status, choices: STATUS, edit: (p, s) => run(() => setPhaseStatus(p.id, s as PhaseStatus)) },
      // A new start keeps the phase's length, the way dragging its bar does.
      { key: "startsOn", label: "Starts", type: "date", width: 172, value: (p) => p.startsOn, edit: (p, d) => move(() => updatePhaseDates(p.id, d, addDays(d, p.startsOn && p.endsOn ? daysBetween(p.startsOn, p.endsOn) : 0))) },
      { key: "endsOn", label: "Ends", type: "date", width: 172, value: (p) => p.endsOn, edit: (p, d) => move(() => updatePhaseDates(p.id, p.startsOn && p.startsOn <= d ? p.startsOn : d, d)) },
      { key: "days", label: "Days", type: "number", width: 90, value: (p) => (p.startsOn && p.endsOn ? daysBetween(p.startsOn, p.endsOn) + 1 : null) },
      { key: "flag", label: "Needs attention", type: "text", width: 240, value: (p) => (p.waiting ? `Waiting: ${p.waiting}` : p.late ? lateLabel(p.late) : null) },
    ],
    [projects, run, move, today],
  );
  const menu = (p: PhaseRow): MenuEntry[] => [
    { group: p.name },
    { label: "Open job schedule", icon: IconArrowRight, href: `/app/projects/${p.job}?tab=schedule` },
    { group: "Running behind?" },
    { label: "Push this and later phases 1 day", icon: IconArrowRight, onSelect: () => move(() => shiftPhases(p.id, 1)) },
    { label: "Push this and later phases 1 week", icon: IconChevronRight, onSelect: () => move(() => shiftPhases(p.id, 7)) },
    { label: "Pull them in 1 week", icon: IconChevronLeft, onSelect: () => move(() => shiftPhases(p.id, -7)) },
    "sep",
    { label: "Remove phase", icon: IconTrash, danger: true, onSelect: () => run(() => deletePhase(p.id), { confirm: { title: `Remove “${p.name}”?`, body: "It comes off the schedule for you and your client.", confirmLabel: "Remove", tone: "danger" } }) },
  ];
  const tabs = <ViewTabs tabs={TABS} value={view} onChange={setView} />;
  const empty = <><EmptyArt scene="site" /><p>Start a job and its phases show up here.</p><Link className="btn btn--primary" href="/app/projects/new">New job</Link></>;
  const newJob = <Link className="btn btn--primary btn--sm work__go" href="/app/projects/new"><IconPlus className="ti" size={15} aria-hidden /><span>New job</span></Link>;

  if (view === "timeline")
    return (
      <WorkView icon={IconCalendar} title="Schedule" lead={LEAD} count={`${rows.length} ${rows.length === 1 ? "phase" : "phases"}`} views={tabs} tools={newJob} className="work__scroll--board">
        {projects.length === 0 ? <div className="grid-empty">{empty}</div> : <ScheduleBoard editable shadeWeekends={shadeWeekends} linkJobs projects={projects} />}
      </WorkView>
    );
  return (
    <DataGrid
      id="schedule"
      icon={IconCalendar}
      title="Schedule"
      lead={LEAD}
      noun={["phase", "phases"]}
      rows={rows}
      rowId={(p) => p.id}
      columns={columns}
      views={tabs}
      groupBy="job"
      menu={menu}
      add={{
        label: "New phase",
        placeholder: "Phase name, then Enter",
        per: "job",
        // Follows on from the job's last phase, for a working week.
        run: (name, job) => {
          const last = projects.find((p) => p.id === job)?.phases.reduce((m, p) => ((p.endsOn ?? "") > m ? p.endsOn! : m), "") ?? "";
          const from = last >= today ? addDays(last, 1) : today;
          return run(() => createPhase(job!, { name, startsOn: from, endsOn: addDays(from, 4) }));
        },
      }}
      action={newJob}
      empty={projects.length ? null : empty}
    />
  );
}
