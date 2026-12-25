export type ProjectTab = "quote" | "schedule" | "photos" | "changes" | "messages";

export const PROJECT_TABS: { value: ProjectTab; label: string }[] = [
  { value: "quote", label: "Quote" },
  { value: "schedule", label: "Schedule" },
  { value: "photos", label: "Photos" },
  { value: "changes", label: "Changes" },
  { value: "messages", label: "Messages" },
];
