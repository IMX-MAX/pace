/** Stored job statuses and the names contractors see. */
export const PROJECT_STATUSES = ["quoting", "active", "complete", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  quoting: "Not started",
  active: "In progress",
  complete: "Complete",
  archived: "Archived",
};
