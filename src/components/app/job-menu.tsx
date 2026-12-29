"use client";

import { useCallback } from "react";
import { deleteProjects, emailClientLink, replaceClientLink, setProjectStatus } from "@/app/actions/projects";
import type { MenuEntry } from "@/components/ui/context-menu";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { useJobEditor } from "./job-editor";
import { type ProjectStatus, STATUS_LABEL } from "@/content/project-status";
import { copyText } from "@/lib/clipboard";
import {
  IconAlertCircleFilled, IconArrowRight, IconEdit, IconCircleCheckFilled, IconCircleDashed, IconCircleDot, IconEye, IconFileDollar, IconLink, IconMail, IconTrash, IconArchive, IconRefresh, IconRestart,
} from "@/lib/icons";

export type MenuJob = { id: string; name: string; status: ProjectStatus; token: string };

const STATUS_ICON = { quoting: IconCircleDashed, active: IconCircleDot, complete: IconCircleCheckFilled, archived: IconArchive } as const;

/** Which part of the menu to build: everything (right-click), status only (status pill) or everything but status (⋯ button). */
export type JobMenuPart = "all" | "status" | "actions";

/** Right-click actions for one or many jobs. With several selected, actions apply to all of them. */
export function useJobMenu() {
  const run = useRunAction();
  const toast = useToast();
  const editJob = useJobEditor();

  return useCallback(
    (job: MenuJob, selection: MenuJob[] = [], part: JobMenuPart = "all"): MenuEntry[] => {
      const many = selection.length > 1 && selection.some((s) => s.id === job.id) ? selection : [job];
      const ids = many.map((j) => j.id);
      const label = many.length > 1 ? `${many.length} jobs` : `“${job.name}”`;
      const status = (s: ProjectStatus) => () => run(() => setProjectStatus(ids, s));
      const del = () =>
        run(() => deleteProjects(ids), {
          confirm: {
            title: `Delete ${label}?`,
            body: "This removes the quote, schedule, photos, changes, costs, messages and bill for good. The client link stops working. Clients stay on file.",
            confirmLabel: "Delete",
            tone: "danger",
          },
        });
      const statusItems: MenuEntry[] = (["quoting", "active", "complete"] as const).map((s) => ({
        label: STATUS_LABEL[s],
        icon: STATUS_ICON[s],
        hint: many.every((j) => j.status === s) ? "Current" : undefined,
        disabled: many.every((j) => j.status === s),
        onSelect: status(s),
      }));
      if (many.length > 1)
        return [
          { group: `${many.length} jobs selected` },
          ...statusItems,
          "sep",
          many.every((j) => j.status === "archived")
            ? { label: "Restore", icon: IconRestart, onSelect: status("complete") }
            : { label: "Archive", icon: IconArchive, onSelect: status("archived") },
          { label: `Delete ${many.length} jobs`, icon: IconTrash, danger: true, onSelect: del },
        ];
      const restoreOrArchive: MenuEntry =
        job.status === "archived"
          ? { label: "Restore", icon: IconRestart, onSelect: status("complete") }
          : { label: "Archive", icon: IconArchive, onSelect: status("archived"), hint: job.status === "complete" ? undefined : "Hides it" };
      if (part === "status") return job.status === "archived" ? [...statusItems, "sep", restoreOrArchive] : statusItems;
      const actions: MenuEntry[] = [
        { label: "Edit details…", icon: IconEdit, onSelect: () => editJob(job.id) },
        { label: "Open quote", icon: IconFileDollar, href: `/app/projects/${job.id}/quote` },
        { label: "Preview client link", icon: IconEye, onSelect: () => void window.open(`/p/${job.token}`, "_blank", "noopener") },
        {
          label: "Copy client link",
          icon: IconLink,
          onSelect: async () => toast((await copyText(`${location.origin}/p/${job.token}`)) ? "Client link copied" : "Couldn't copy. Open the job to copy it from there."),
        },
        {
          label: "Email client link",
          icon: IconMail,
          onSelect: async () => {
            try {
              const r = await emailClientLink(job.id, "link");
              if (!r.ok) {
                toast(r.error, <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
                return;
              }
              if (!r.data.emailed) {
                const copied = await copyText(`${location.origin}/p/${job.token}`);
                toast(copied ? (r.message ?? "Client link copied") : "Couldn't copy. Open the job to copy it from there.");
                return;
              }
              toast(r.message ?? "Client link emailed");
            } catch {
              toast("We couldn't reach Pace. Check your connection and try again.", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
            }
          },
        },
        {
          label: "Replace client link…",
          icon: IconRefresh,
          onSelect: () =>
            void run(() => replaceClientLink(job.id), {
              confirm: {
                title: "Replace the client link?",
                body: "The old link stops working for everyone who has it, including links in emails you already sent. You'll need to send your client the new one.",
                confirmLabel: "Replace link",
              },
            }),
        },
      ];
      if (part === "actions") return [...actions, "sep", restoreOrArchive, { label: "Delete job", icon: IconTrash, danger: true, onSelect: del }];
      return [
        { label: "Open", icon: IconArrowRight, href: `/app/projects/${job.id}` },
        ...actions,
        "sep",
        { group: "Status" },
        ...statusItems,
        "sep",
        restoreOrArchive,
        { label: "Delete job", icon: IconTrash, danger: true, onSelect: del },
      ];
    },
    [run, toast, editJob],
  );
}
