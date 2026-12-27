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
