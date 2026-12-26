export type ProjectTab = "overview" | "quote" | "schedule" | "changes" | "money" | "log" | "photos" | "files" | "messages";

export const PROJECT_TABS: { value: ProjectTab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "quote", label: "Quote" },
  { value: "schedule", label: "Schedule" },
  { value: "changes", label: "Changes" },
  { value: "money", label: "Money" },
  { value: "log", label: "Daily log" },
  { value: "photos", label: "Photos" },
  { value: "files", label: "Files" },
  { value: "messages", label: "Messages" },
];
export const DEFAULT_TAB: ProjectTab = "overview";
