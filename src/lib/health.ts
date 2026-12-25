import { daysBetween } from "./dates";

type Phase = { status: string; endsOn: string | null };

/** A phase is late once its end date has passed and it isn't marked done. */
export const isLate = (p: Phase, today: string) => p.status !== "done" && !!p.endsOn && p.endsOn < today;

export const daysLate = (p: Phase, today: string) => (isLate(p, today) ? daysBetween(p.endsOn!, today) : 0);

export const lateLabel = (days: number) => `${days} day${days === 1 ? "" : "s"} late`;

/** The oldest overdue phase on a job, or nothing when it's on track. */
export function worstLate<P extends Phase>(phases: P[], today: string): P | undefined {
  return phases.filter((p) => isLate(p, today)).sort((a, b) => a.endsOn!.localeCompare(b.endsOn!))[0];
}
