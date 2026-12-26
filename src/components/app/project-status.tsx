"use client";

import { useRouter } from "next/navigation";
import { drawJobArt } from "@/app/actions/art";
import { type MenuEntry, useContextMenu } from "@/components/ui/context-menu";
import { useRunAction } from "@/components/ui/use-run-action";
import { STATUS_LABEL } from "@/content/project-status";
import { IconChevronDown, IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconArchive, IconEdit, IconMenuDots, IconPhoto } from "@/lib/icons";
import { useJobEditor } from "./job-editor";
import { type JobMenuPart, type MenuJob, useJobMenu } from "./job-menu";

const ICON = { quoting: IconCircleDashed, active: IconCircleDot, complete: IconCircleCheckFilled, archived: IconArchive } as const;

/** Opens a job menu part under a button. Deleting from the job page goes back to the dashboard. */
function useOpenBelow(job: MenuJob, part: JobMenuPart) {
  const open = useContextMenu();
  const menu = useJobMenu();
  const router = useRouter();
  const run = useRunAction();
  // Only the "more" menu offers a new drawing.
  const redraw: MenuEntry[] = part === "actions" ? [{ label: "Redraw banner", icon: IconPhoto, onSelect: () => run(() => drawJobArt(job.id, true)) }] : [];
  return (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    open(
      { clientX: r.left, clientY: r.bottom + 6 },
      [...redraw, ...menu(job, [], part).map((x) => (typeof x === "object" && "label" in x && x.danger ? { ...x, onSelect: async () => (await x.onSelect?.()) && router.push("/app") } : x))],
    );
  };
}

/** Status pill on the job page: only changes the job's status. */
export function ProjectStatusButton({ job }: { job: MenuJob }) {
  const onClick = useOpenBelow(job, "status");
  const Icon = ICON[job.status];
  return (
    <button type="button" className="status-pill" data-status={job.status} aria-haspopup="menu" onClick={onClick}>
      <Icon className="ti" size={14} aria-hidden />
      {STATUS_LABEL[job.status]}
      <IconChevronDown className="ti" size={12} aria-hidden />
    </button>
  );
}

/** "⋯" next to the status pill: edit, quote, client link, archive and delete. */
export function JobMoreButton({ job }: { job: MenuJob }) {
  const onClick = useOpenBelow(job, "actions");
  return (
    <button type="button" className="icon-btn" aria-haspopup="menu" aria-label="More job actions" onClick={onClick}>
      <IconMenuDots className="ti" size={16} aria-hidden />
    </button>
  );
}

export function EditJobButton({ id }: { id: string }) {
  const edit = useJobEditor();
  return (
    <button type="button" className="btn btn--outline btn--sm" onClick={() => edit(id)}>
      <IconEdit className="ti" size={14} aria-hidden />
      Edit details
    </button>
  );
}
