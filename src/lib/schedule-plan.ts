import { isIconKey } from "@/content/icons";
import { addDays, toDay } from "./dates";

/** One phase of a ready-made schedule. `start` is how many working days in it begins; `days` is how many it takes. */
export type Step = { name: string; icon: string | null; start: number; days: number };
export type Dated = { name: string; icon: string | null; startsOn: string; endsOn: string };

const isWeekend = (d: string) => toDay(d).getUTCDay() % 6 === 0;

/** Turns steps into real dates from a start day, stepping over Saturdays and Sundays unless the crew works them. */
export function layOut(steps: Step[], startsOn: string, weekends: boolean): Dated[] {
  const open = [startsOn];
  while (!weekends && isWeekend(open[0])) open[0] = addDays(open[0], 1);
  const dayAt = (n: number) => {
    while (open.length <= n) {
      let next = addDays(open[open.length - 1], 1);
      while (!weekends && isWeekend(next)) next = addDays(next, 1);
      open.push(next);
    }
    return open[n];
  };
  return steps.map((s) => ({ name: s.name, icon: s.icon, startsOn: dayAt(s.start), endsOn: dayAt(s.start + s.days - 1) }));
}

/** The first working day after another day. */
export function nextWorkday(after: string) {
  let d = addDays(after, 1);
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

/** The other way round: a job's phases as steps, so the next job like it can start from them. */
export function toSteps(phases: { name: string; icon: string | null; startsOn: string | null; endsOn: string | null }[]): Step[] {
  const dated = phases.filter((p) => p.startsOn).map((p) => ({ ...p, startsOn: p.startsOn!, endsOn: p.endsOn ?? p.startsOn! }));
  if (!dated.length) return [];
  const first = dated.reduce((m, p) => (p.startsOn < m ? p.startsOn : m), dated[0].startsOn);
  const workdays = (from: string, to: string) => {
    let n = 0;
    for (let d = from; d < to; d = addDays(d, 1)) if (!isWeekend(d)) n++;
    return n;
  };
  return dated
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.endsOn.localeCompare(b.endsOn))
    .map((p) => ({ name: p.name, icon: p.icon, start: workdays(first, p.startsOn), days: Math.max(1, workdays(p.startsOn, addDays(p.endsOn, 1))) }));
}

const MOST_STEPS = 60;

/** Reads steps that came from a form or from the AI. Anything that isn't a real phase is dropped, and the first one starts on day 0. */
export function cleanSteps(raw: unknown): Step[] {
  if (!Array.isArray(raw)) return [];
  const steps = raw.slice(0, MOST_STEPS).flatMap((x): Step[] => {
    const s = x as Record<string, unknown> | null;
    const name = typeof s?.name === "string" ? s.name.replace(/\s+/g, " ").trim().slice(0, 80) : "";
    const start = Math.round(Number(s?.start));
    const days = Math.round(Number(s?.days));
    if (!name || !Number.isFinite(start) || !Number.isFinite(days) || start < 0 || start > 700) return [];
    return [{ name, icon: isIconKey(s?.icon) ? s.icon : null, start, days: Math.min(120, Math.max(1, days)) }];
  });
  const first = Math.min(...steps.map((s) => s.start));
  return steps.map((s) => ({ ...s, start: s.start - first })).sort((a, b) => a.start - b.start);
}

/** Leaves some steps out and closes the days only they were using. Waiting time that was already there stays. */
export function without(steps: Step[], gone: Set<number>): Step[] {
  const kept = steps.filter((_, i) => !gone.has(i));
  const on = (list: Step[], day: number) => list.some((s) => s.start <= day && day < s.start + s.days);
  const freed: number[] = [];
  for (let d = 0; d < Math.max(0, ...steps.map((s) => s.start + s.days)); d++) if (on(steps, d) && !on(kept, d)) freed.push(d);
  return kept.map((s) => ({ ...s, start: s.start - freed.filter((d) => d < s.start).length }));
}

const HINTS: Record<string, RegExp> = {
  kitchen: /kitchen|cabinet|backsplash|counter ?top|island/gi,
  bathroom: /bath|shower|vanity|toilet|tub\b/gi,
  basement: /basement|egress|sump/gi,
  addition: /addition|foundation|second stor|extension/gi,
  deck: /deck|pergola|railing|composite/gi,
  exterior: /siding|roof|shingle|eaves|gutter|exterior|stucco/gi,
};

/** The ready-made schedule closest to what a job is about, or null when none is. */
export function closestReady(words: string): string | null {
  const [best] = Object.entries(HINTS).map(([id, re]) => ({ id, n: words.match(re)?.length ?? 0 })).sort((a, b) => b.n - a.n);
  return best.n ? best.id : null;
}
