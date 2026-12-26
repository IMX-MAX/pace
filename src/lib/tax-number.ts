/** Reads a GST/HST number typed any way ("123456789rt0001") and writes it the way the CRA does. Null when it isn't one. */
export function readTaxNumber(raw: string): string | null {
  const m = raw.toUpperCase().replace(/[\s-]/g, "").match(/^(\d{9})(RT\d{4})?$/);
  return m && (m[2] ? `${m[1]} ${m[2]}` : m[1]);
}
