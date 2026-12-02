/** Swatches a contractor can tint a job's icon with. Stored as the key; unknown keys fall back to none. */
export const JOB_COLORS = [
  { key: "slate", label: "Slate", hex: "#7c8597" },
  { key: "pace", label: "Pace", hex: "#909cc2" },
  { key: "blue", label: "Blue", hex: "#4f86f7" },
  { key: "teal", label: "Teal", hex: "#2fa49a" },
  { key: "green", label: "Green", hex: "#3f9d5a" },
  { key: "amber", label: "Amber", hex: "#d49a2a" },
  { key: "orange", label: "Orange", hex: "#e07a3f" },
  { key: "red", label: "Red", hex: "#d9534f" },
  { key: "pink", label: "Pink", hex: "#d4609a" },
  { key: "violet", label: "Violet", hex: "#8a63d2" },
] as const;

export type JobColor = (typeof JOB_COLORS)[number]["key"];

export const isJobColor = (v: unknown): v is JobColor => JOB_COLORS.some((c) => c.key === v);
export const jobColorHex = (v: string | null | undefined) => JOB_COLORS.find((c) => c.key === v)?.hex ?? null;
