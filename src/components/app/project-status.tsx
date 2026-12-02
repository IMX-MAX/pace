"use client";

import { useRouter } from "next/navigation";
import { useContextMenu } from "@/components/ui/context-menu";
import { STATUS_LABEL } from "@/content/project-status";
import { IconChevronDown, IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconArchive, IconEdit } from "@/lib/icons";
import { useJobEditor } from "./job-editor";
import { type MenuJob, useJobMenu } from "./job-menu";

const ICON = { quoting: IconCircleDashed, active: IconCircleDot, complete: IconCircleCheckFilled, archived: IconArchive } as const;

/** Status pill on the job page; opens the same actions as right-clicking the job. */
export function ProjectStatusButton({ job }: { job: MenuJob }) {
  const open = useContextMenu();
  const menu = useJobMenu();
  const router = useRouter();
  const Icon = ICON[job.status];
  return (
    <button
      type="button"
      className="status-pill"
      data-status={job.status}
      aria-haspopup="menu"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        open(
          { clientX: r.left, clientY: r.bottom + 6 },
          menu(job).filter((x) => !(typeof x === "object" && "href" in x && x.href === `/app/projects/${job.id}`)).map((x) =>
            typeof x === "object" && "label" in x && x.danger ? { ...x, onSelect: async () => (await x.onSelect?.()) && router.push("/app") } : x,
          ),
        );
      }}
    >
      <Icon className="ti" size={14} aria-hidden />
      {STATUS_LABEL[job.status]}
      <IconChevronDown className="ti" size={12} aria-hidden />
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
