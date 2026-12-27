/** Contractors and clients read dates in the contractor's zone. One zone until orgs pick their own. */
export const APP_TIME_ZONE = "America/Toronto";

/** Calendar dates are stored as "YYYY-MM-DD" and handled at noon UTC so no zone can shift the day. */
export function toDay(value: string): Date {
  return new Date(`${value}T12:00:00Z`);
}

export function dayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayString(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(new Date());
}

/** The calendar day a moment falls on, in the contractor's zone. */
export function dayInZone(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(at);
}

export function addDays(value: string, days: number): string {
  const d = toDay(value);
  d.setUTCDate(d.getUTCDate() + days);
  return dayString(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toDay(to).getTime() - toDay(from).getTime()) / 86_400_000);
}

export function fmtDay(value: string | null | undefined, opts: { year?: boolean; weekday?: boolean } = {}): string {
  if (!value) return "—";
  return toDay(value).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(opts.year ? { year: "numeric" } : {}),
    ...(opts.weekday ? { weekday: "long" } : {}),
  });
}

/** "January 8" or "Monday, December 14", for emails and anywhere there's room to spell it out. */
export function fmtDayLong(value: string, { weekday = false } = {}): string {
  return toDay(value).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", ...(weekday ? { weekday: "long" } : {}) });
}

/** "December 8, 2:14 PM" */
export function fmtStampLong(value: Date): string {
  return value.toLocaleString("en-US", { timeZone: APP_TIME_ZONE, month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" at ", ", ");
}

export function fmtStamp(value: Date | null | undefined): string {
  if (!value) return "—";
  return value.toLocaleString("en-US", { timeZone: APP_TIME_ZONE, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function fmtStampDay(value: Date | null | undefined): string {
  if (!value) return "—";
  return value.toLocaleDateString("en-US", { timeZone: APP_TIME_ZONE, month: "short", day: "numeric" });
}

export function relativeDays(value: Date, now = new Date()): string {
  const d = Math.floor((now.getTime() - value.getTime()) / 86_400_000);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  return `${d} days ago`;
}

export function greeting(now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: APP_TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}
