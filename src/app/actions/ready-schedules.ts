"use server";

import { and, asc, count, eq, max } from "drizzle-orm";
import { READY_SCHEDULES } from "@/content/schedules";
import { getDb, schema } from "@/db";
import { layOut, toSteps } from "@/lib/schedule-plan";
import { day, requiredText, uuid } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const MOST_PHASES = 80;
const MOST_SAVED = 40;

/** Fills a job's schedule from a ready-made one, or one this company saved. Phases already there stay put. */
export async function fillSchedule(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("fillSchedule", async () => {
    const { project, org } = await projectForAction(String(form.get("projectId") ?? ""));
    const startsOn = day(form, "startsOn", { label: "a start date", required: true })!;
    const pick = String(form.get("schedule") ?? "");
    const db = getDb();
    const t = schema.scheduleTemplates;
    const steps =
      READY_SCHEDULES.find((r) => r.id === pick)?.steps ??
      (/^[0-9a-f-]{36}$/i.test(pick) ? (await db.select({ steps: t.steps }).from(t).where(and(eq(t.id, pick), eq(t.organizationId, org.id))).limit(1))[0]?.steps : undefined);
    if (!steps?.length) throw new UserError("Pick a schedule to start from.");
    const phases = layOut(steps, startsOn, form.get("weekends") === "on");
    const p = schema.phases;
    const [{ last, have }] = await db.select({ last: max(p.position), have: count() }).from(p).where(eq(p.projectId, project.id));
    if (have + phases.length > MOST_PHASES) throw new UserError("This job already has a lot of phases. Remove some first.");
    const ends = phases.reduce((m, x) => (x.endsOn > m ? x.endsOn : m), phases[0].endsOn);
    const starts = phases.reduce((m, x) => (x.startsOn < m ? x.startsOn : m), phases[0].startsOn);
    const add = db.insert(p).values(phases.map((x, i) => ({ ...x, projectId: project.id, position: (last ?? -1) + 1 + i })));
    // The job's own dates stretch to fit, and never shrink.
    const dates = {
      startsOn: !project.startsOn || starts < project.startsOn ? starts : project.startsOn,
      finishesOn: !project.finishesOn || ends > project.finishesOn ? ends : project.finishesOn,
    };
    await db.batch([add, db.update(schema.projects).set(dates).where(eq(schema.projects.id, project.id))]);
    refreshRecord(project.clientLinkToken);
    return phases.length;
  });
  return result.ok ? { ok: true, data: undefined, message: `${result.data} phases added. Drag any of them to adjust` } : result;
}

/** Keeps this job's schedule to start the next one from. Saving under the same name replaces it. */
export async function keepSchedule(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "keepSchedule",
    async () => {
      const { project, org } = await projectForAction(uuid(form, "projectId"));
      const name = requiredText(form, "name", { label: "a name", max: 60 });
      const db = getDb();
      const steps = toSteps(await db.select().from(schema.phases).where(eq(schema.phases.projectId, project.id)).orderBy(asc(schema.phases.position)));
      if (!steps.length) throw new UserError("Give the phases dates first, then save the schedule.");
      const t = schema.scheduleTemplates;
      const mine = await db.select({ id: t.id, name: t.name }).from(t).where(eq(t.organizationId, org.id));
      const same = mine.find((m) => m.name.toLowerCase() === name.toLowerCase());
      if (same) await db.update(t).set({ name, steps }).where(eq(t.id, same.id));
      else {
        if (mine.length >= MOST_SAVED) throw new UserError(`You can keep ${MOST_SAVED} schedules. Delete one you don't use first.`);
        await db.insert(t).values({ organizationId: org.id, name, steps });
      }
      refreshRecord();
    },
    "Saved. It's under Ready-made on every job",
  );
}

export async function dropSchedule(id: string): Promise<ActionResult> {
  return attempt("dropSchedule", async () => {
    const { org } = await memberForAction();
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new UserError("That schedule doesn't exist anymore.");
    const t = schema.scheduleTemplates;
    await getDb().delete(t).where(and(eq(t.id, id), eq(t.organizationId, org.id)));
    refreshRecord();
  });
}
