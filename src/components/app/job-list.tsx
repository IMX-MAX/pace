"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ContextTarget, type MenuAction } from "@/components/ui/context-menu";
import { Segmented } from "@/components/ui/segmented";
import { SelectionArea, SelectionBar, useSelection } from "@/components/ui/selection";
import { StoredIcon } from "@/components/ui/stored-icon";
import type { ProjectStatus } from "@/content/project-status";
import { IconArrowRight, IconHomeFilled } from "@/lib/icons";
import { type MenuJob, useJobMenu } from "./job-menu";
import { JobBadge } from "./status-badge";

export type JobRow = MenuJob & { client: string; icon: string | null; color?: string | null; now: string; next: string; progress: number; waiting: number };

type View = "open" | "complete" | "archived";
const VIEW: Record<View, (s: ProjectStatus) => boolean> = {
  open: (s) => s === "quoting" || s === "active",
  complete: (s) => s === "complete",
  archived: (s) => s === "archived",
};

/** The dashboard's job list: tabs by status, right-click actions and drag to select. */
export function JobList({ jobs }: { jobs: JobRow[] }) {
  const counts = useMemo(() => ({ open: jobs.filter((j) => VIEW.open(j.status)).length, complete: jobs.filter((j) => VIEW.complete(j.status)).length, archived: jobs.filter((j) => VIEW.archived(j.status)).length }), [jobs]);
  const [view, setView] = useState<View>("open");
  const shown = jobs.filter((j) => VIEW[view](j.status));

  return (
    <SelectionArea className="card card--stack rise joblist" as="section">
      <div className="panel__head" style={{ paddingBottom: 12 }}>
        <h3>Jobs</h3>
        <span className="spacer" />
        <Segmented
          label="Show jobs"
          value={view}
          onChange={setView}
          options={[
            { value: "open", label: `Open ${counts.open}` },
            { value: "complete", label: `Complete ${counts.complete}` },
            { value: "archived", label: `Archived ${counts.archived}` },
          ]}
        />
      </div>
      <Rows key={view} jobs={shown} all={jobs} empty={view === "open" ? "No open jobs. Start one with New job." : view === "complete" ? "Jobs you mark complete show up here. Archive them when you're done." : "Archived jobs land here. Restore one any time."} />
      <Bar jobs={jobs} />
    </SelectionArea>
  );
}

function Rows({ jobs, all, empty }: { jobs: JobRow[]; all: JobRow[]; empty: string }) {
  const { has, selected } = useSelection();
  const menu = useJobMenu();
  if (!jobs.length) return <div className="blocker view-swap"><span className="t-label muted">{empty}</span></div>;
  return (
    <div className="view-swap">
      {jobs.map((j, i) => (
        <ContextTarget key={j.id} items={() => menu(j, all.filter((x) => selected.includes(x.id)))}>
          <Link href={`/app/projects/${j.id}`} className="job" data-select-id={j.id} data-selected={has(j.id) ? "" : undefined} draggable={false} style={{ "--i": i } as React.CSSProperties}>
            <span className="project__icon project__icon--mono" data-color={j.color ?? undefined}><StoredIcon name={j.icon} fallback={IconHomeFilled} /></span>
            <div style={{ minWidth: 0 }}>
              <div className="job__title truncate">{j.name}</div>
              <div className="job__sub truncate">{j.client}</div>
            </div>
            <div className="hide-sm" style={{ minWidth: 0 }}>
              <div className="t-caption truncate">{j.now}</div>
              <div className="job__sub truncate">{j.next}</div>
            </div>
            <div className="hide-sm stack" style={{ gap: 4 }}>
              <div className="meter meter--primary"><span style={{ width: `${j.progress}%` }} /></div>
              <span className="t-caption muted num">{j.progress}% complete</span>
            </div>
            <div className="hide-sm"><JobBadge waiting={j.waiting} status={j.status} /></div>
            <span className="muted"><IconArrowRight className="ti" size={16} aria-hidden /></span>
          </Link>
        </ContextTarget>
      ))}
    </div>
  );
}

function Bar({ jobs }: { jobs: JobRow[] }) {
  const menu = useJobMenu();
  return (
    <SelectionBar
      noun={["job", "jobs"]}
      actions={(ids) => {
        const sel = jobs.filter((j) => ids.includes(j.id));
        if (!sel.length) return [];
        return menu(sel[0], sel.length > 1 ? sel : []).filter((e): e is MenuAction => typeof e === "object" && "label" in e && !e.href && e.label !== "Preview client link" && e.label !== "Copy client link");
      }}
    />
  );
}
