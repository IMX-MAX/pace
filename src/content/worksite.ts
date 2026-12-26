export const WEATHER = ["Clear", "Cloudy", "Rain", "Snow", "Extreme cold", "Extreme heat"] as const;

export const FILE_KINDS = [
  { value: "contract", label: "Contract" },
  { value: "drawing", label: "Drawing" },
  { value: "permit", label: "Permit" },
  { value: "warranty", label: "Warranty" },
  { value: "other", label: "Other" },
] as const;
export type FileKind = (typeof FILE_KINDS)[number]["value"];
export const fileKindLabel = (k: FileKind) => FILE_KINDS.find((x) => x.value === k)?.label ?? "Other";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Types we keep, by extension. The browser's own type is ignored because it's easy to fake. */
export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
  dwg: "application/acad",
  dxf: "application/dxf",
};
export const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

export const fmtBytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
