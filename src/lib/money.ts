/** $20 million: the most one amount can be, inside what the database can hold. */
export const MAX_CENTS = 2_000_000_000;

/** Money is integer cents everywhere. These helpers only format and parse. */
export function cents(value: number, { sign = false, exact = false } = {}): string {
  const prefix = sign && value > 0 ? "+" : value < 0 ? "−" : "";
  const abs = Math.abs(value) / 100;
  const digits = exact || !Number.isInteger(abs) ? 2 : 0;
  return `${prefix}$${abs.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Whole dollars, for headline numbers. */
export function dollars(value: number, { sign = false } = {}): string {
  const prefix = sign && value > 0 ? "+" : value < 0 ? "−" : "";
  return `${prefix}$${Math.round(Math.abs(value) / 100).toLocaleString("en-US")}`;
}

/** "1,250.50" or "$1250" → 125050. Returns null when it isn't a number. */
export function parseCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^[-+]?\d*(\.\d{0,2})?$/.test(cleaned) || cleaned === "" || cleaned === "-" || cleaned === "+") return null;
  return Math.round(Number(cleaned) * 100);
}

export function lineTotal(quantity: number | string, unitPriceCents: number): number {
  return Math.round(Number(quantity) * unitPriceCents);
}
