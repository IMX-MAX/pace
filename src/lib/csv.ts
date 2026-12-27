export type Row = Record<string, unknown>;

export function csv(rows: Row[], skip = new Set<string>()): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]).filter((c) => !skip.has(c));
  const cell = (v: unknown) => {
    let s = v == null ? "" : v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
    // Other people type some of this. A spreadsheet runs a cell that starts like a formula, so those are marked as text.
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s) && !/^[-+]?[\d\s().-]+$/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}
