import { addDays, APP_TIME_ZONE, dayInZone, toDay } from "./dates";

export type Clock = { startedAt: Date | string; endedAt: Date | string | null; breakMinutes: number; breakStartedAt: Date | string | null };

const ms = (v: Date | string) => new Date(v).getTime();

/** Seconds worked so far, with breaks taken out. */
export function workedSeconds(e: Clock, now = Date.now()): number {
  const end = e.endedAt ? ms(e.endedAt) : now;
  const resting = e.breakStartedAt && !e.endedAt ? Math.max(0, now - ms(e.breakStartedAt)) : 0;
  return Math.max(0, Math.floor((end - ms(e.startedAt) - resting) / 1000) - e.breakMinutes * 60);
}
export const workedMinutes = (e: Clock, now?: number) => Math.round(workedSeconds(e, now) / 60);

export const costOf = (minutes: number, hourlyCents: number) => Math.round((minutes * hourlyCents) / 60);

/** "7h 30m", "45m" */
export function fmtMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

/** "2:04:09" */
export function fmtClock(seconds: number): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(seconds / 3600)}:${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`;
}

/** The Monday of the week a day falls in. */
export const weekStart = (day: string) => addDays(day, -((toDay(day).getUTCDay() + 6) % 7));

/** "HH:MM" in the contractor's zone. */
export const timeInZone = (at: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(at));
/** "7:58 AM" */
export const fmtTime = (at: Date | string) => new Date(at).toLocaleTimeString("en-US", { timeZone: APP_TIME_ZONE, hour: "numeric", minute: "2-digit" });

/** The moment a clock on the wall in the contractor's zone shows this day and time. */
export function atZone(day: string, time: string): Date {
  const guess = Date.parse(`${day}T${time}:00Z`);
  const shown = (t: number) => Date.parse(`${dayInZone(new Date(t))}T${timeInZone(new Date(t))}:00Z`);
  // Two passes: the second settles days when the clocks change.
  let at = guess - (shown(guess) - guess);
  at -= shown(at) - guess;
  return new Date(at);
}

/** Someone who is still "on the clock" from an earlier day, or for longer than anyone works, forgot to stop. */
export const forgotten = (startedAt: Date | string, today: string, now = Date.now()) => dayInZone(new Date(startedAt)) < today ? now - ms(startedAt) > 6 * 3_600_000 : now - ms(startedAt) > 16 * 3_600_000;
