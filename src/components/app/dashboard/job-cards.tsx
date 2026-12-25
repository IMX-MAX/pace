"use client";

import { EmptyArt } from "@/components/art/empty-art";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { ContextTarget, type MenuAction } from "@/components/ui/context-menu";
import { Segmented } from "@/components/ui/segmented";
import { SelectionArea, SelectionBar, useSelection } from "@/components/ui/selection";
import { StoredIcon } from "@/components/ui/stored-icon";
import type { ProjectStatus } from "@/content/project-status";
import { IconHomeFilled, IconPlus } from "@/lib/icons";
import { useJobMenu } from "../job-menu";
import { JobBadge } from "../status-badge";
import { JobInspector } from "./job-inspector";
import type { JobCard } from "./types";

type View = "open" | "complete" | "archived";
const VIEW: Record<View, (s: ProjectStatus) => boolean> = {
  open: (s) => s === "quoting" || s === "active",
  complete: (s) => s === "complete",
  archived: (s) => s === "archived",
};
const EMPTY: Record<View, string> = {
  open: "No open jobs. Start one with New job.",
  complete: "Jobs you mark complete show up here. Archive them when you're done.",
  archived: "Archived jobs land here. Restore one any time.",
};

/** Wide enough for the inspector to sit beside the cards; narrower screens open the job itself. */
const canInspect = () => window.matchMedia("(min-width: 900px) and (hover: hover)").matches;

/** Job cards by status. Click for a quick look, double-click or Enter to open, drag to select, right-click for actions. */
export function JobCards({ jobs }: { jobs: JobCard[] }) {
  const counts = useMemo(() => Object.fromEntries((Object.keys(VIEW) as View[]).map((v) => [v, jobs.filter((j) => VIEW[v](j.status)).length])) as Record<View, number>, [jobs]);
  const [view, setView] = useState<View>("open");
  const [inspecting, setInspecting] = useState<string | null>(null);
  const close = useCallback(() => setInspecting(null), []);
  const shown = jobs.filter((j) => VIEW[view](j.status));
  const current = jobs.find((j) => j.id === inspecting) ?? null;

  return (
    <section className="dash-section">
      <div className="dash-section__head">
        <h2 className="t-heading">Jobs</h2>
        <span className="spacer" />
        <Segmented
          label="Show jobs"
          value={view}
          onChange={(v) => (setView(v), close())}
          options={[
            { value: "open", label: `Open ${counts.open}` },
            { value: "complete", label: `Complete ${counts.complete}` },
            { value: "archived", label: `Archived ${counts.archived}` },
          ]}
        />
      </div>
      <SelectionArea className="jobcards-area">
        <Cards key={view} jobs={shown} all={jobs} empty={EMPTY[view]} inspecting={inspecting} onInspect={setInspecting} />
        <Bar jobs={jobs} />
      </SelectionArea>
      <JobInspector job={current} onClose={close} />
    </section>
  );
}

function Cards({ jobs, all, empty, inspecting, onInspect }: { jobs: JobCard[]; all: JobCard[]; empty: string; inspecting: string | null; onInspect: (id: string | null) => void }) {
  const { has, selected } = useSelection();
  const menu = useJobMenu();
  const router = useRouter();
  if (!jobs.length)
    return (
      <div className="card jobcards-empty view-swap">
        <EmptyArt scene="site" />
        <span className="t-label muted">{empty}</span>
      </div>
    );
  return (
    <div className="jobcards view-swap">
      {jobs.map((j, i) => (
        <ContextTarget key={j.id} items={() => menu(j, all.filter((x) => selected.includes(x.id)))}>
          <Link
            href={`/app/projects/${j.id}`}
            className="card jobcard"
            data-select-id={j.id}
            data-selected={has(j.id) ? "" : undefined}
            aria-current={inspecting === j.id ? "true" : undefined}
            draggable={false}
            style={{ "--i": i } as React.CSSProperties}
            onClick={(e) => {
              if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.detail !== 1 || j.status === "archived" || !canInspect()) return;
              e.preventDefault();
              onInspect(inspecting === j.id ? null : j.id);
            }}
            onDoubleClick={(e) => {
              if (j.status === "archived" || !canInspect()) return;
              e.preventDefault();
              router.push(`/app/projects/${j.id}`);
            }}
          >
            <div className="jobcard__top">
              <span className="project__icon project__icon--mono" data-color={j.color ?? undefined}><StoredIcon name={j.icon} fallback={IconHomeFilled} /></span>
              <span className="spacer" />
              <JobBadge waiting={j.waiting.length} status={j.status} late={j.late} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="jobcard__title truncate">{j.name}</div>
              <div className="t-caption muted truncate">{j.client}</div>
            </div>
            <div className="jobcard__now">
              <span className="truncate"><b>{j.now}</b></span>
              <span className="t-caption muted truncate">{j.next}</span>
            </div>
            <div className="jobcard__meter">
              <div className="meter meter--primary"><span style={{ width: `${j.progress}%` }} /></div>
              <span className="t-caption muted num">{j.progress}%</span>
            </div>
          </Link>
        </ContextTarget>
      ))}
      <Link href="/app/projects/new" className="jobcard jobcard--new" style={{ "--i": jobs.length } as React.CSSProperties}>
        <IconPlus className="ti" size={18} aria-hidden />
        New job
      </Link>
    </div>
  );
}

function Bar({ jobs }: { jobs: JobCard[] }) {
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
