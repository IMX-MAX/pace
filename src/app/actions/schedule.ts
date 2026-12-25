"use server";

import { and, eq, max, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { addDays } from "@/lib/dates";
import { day, pickIcon, requiredText } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

export type PhaseStatus = (typeof schema.phaseStatus.enumValues)[number];

export async function addPhase(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "addPhase",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const name = requiredText(form, "name", { label: "a phase name", max: 80 });
      const startsOn = day(form, "startsOn", { label: "a start date", required: true });
      const endsOn = day(form, "endsOn", { label: "an end date", required: true });
      if (endsOn! < startsOn!) throw new UserError("The phase ends before it starts.");
      const db = getDb();
      const [{ last }] = await db.select({ last: max(schema.phases.position) }).from(schema.phases).where(eq(schema.phases.projectId, project.id));
      await db.insert(schema.phases).values({ projectId: project.id, position: (last ?? -1) + 1, name, icon: pickIcon(form), startsOn, endsOn });
      if (!project.finishesOn || endsOn! > project.finishesOn) {
        await db.update(schema.projects).set({ finishesOn: endsOn }).where(eq(schema.projects.id, project.id));
      }
      refreshRecord(project.clientLinkToken);
    },
    "Phase added to the schedule",
  );
}

async function phaseForAction(phaseId: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ phase: schema.phases, project: schema.projects })
    .from(schema.phases)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.phases.projectId))
    .where(and(eq(schema.phases.id, phaseId), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That phase doesn't exist anymore.");
  return row;
}

/** One phase is in progress and one is next at a time; starting a phase finishes the one before it. */
export async function setPhaseStatus(phaseId: string, status: PhaseStatus): Promise<ActionResult> {
  return attempt("setPhaseStatus", async () => {
    if (!schema.phaseStatus.enumValues.includes(status)) throw new UserError("That isn't a phase status.");
    const { phase, project } = await phaseForAction(phaseId);
    const db = getDb();
    const others = and(eq(schema.phases.projectId, project.id), ne(schema.phases.id, phase.id));
    const queries = [db.update(schema.phases).set({ status }).where(eq(schema.phases.id, phase.id))];
    if (status === "active") queries.push(db.update(schema.phases).set({ status: "done" }).where(and(others, eq(schema.phases.status, "active"))));
    if (status === "next") queries.push(db.update(schema.phases).set({ status: "todo" }).where(and(others, eq(schema.phases.status, "next"))));
    const [first, ...rest] = queries;
    await db.batch([first, ...rest]);
    if (status === "active" && project.status === "quoting") {
      await db.update(schema.projects).set({ status: "active" }).where(eq(schema.projects.id, project.id));
    }
    refreshRecord(project.clientLinkToken);
  });
}

export async function deletePhase(phaseId: string): Promise<ActionResult> {
  return attempt("deletePhase", async () => {
    const { phase, project } = await phaseForAction(phaseId);
    await getDb().delete(schema.phases).where(eq(schema.phases.id, phase.id));
    refreshRecord(project.clientLinkToken);
  });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
function checkRange(startsOn: string, endsOn: string) {
  if (!DAY.test(startsOn) || !DAY.test(endsOn) || Number.isNaN(Date.parse(startsOn)) || Number.isNaN(Date.parse(endsOn))) throw new UserError("Those dates don't look right.");
  if (endsOn < startsOn) throw new UserError("The phase ends before it starts.");
}

async function stretchProject(project: typeof schema.projects.$inferSelect, startsOn: string, endsOn: string) {
  const set: Partial<typeof schema.projects.$inferInsert> = {};
  if (!project.finishesOn || endsOn > project.finishesOn) set.finishesOn = endsOn;
  if (!project.startsOn || startsOn < project.startsOn) set.startsOn = startsOn;
  if (Object.keys(set).length) await getDb().update(schema.projects).set(set).where(eq(schema.projects.id, project.id));
}

/** Drag-to-create on the schedule board. */
export async function createPhase(projectId: string, input: { name: string; startsOn: string; endsOn: string }): Promise<ActionResult> {
  return attempt(
    "createPhase",
    async () => {
      const { project } = await projectForAction(projectId);
      const name = input.name.trim().slice(0, 80);
      if (!name) throw new UserError("Give the phase a name.");
      checkRange(input.startsOn, input.endsOn);
      const db = getDb();
      const [{ last }] = await db.select({ last: max(schema.phases.position) }).from(schema.phases).where(eq(schema.phases.projectId, project.id));
      await db.insert(schema.phases).values({ projectId: project.id, position: (last ?? -1) + 1, name, startsOn: input.startsOn, endsOn: input.endsOn });
      await stretchProject(project, input.startsOn, input.endsOn);
      refreshRecord(project.clientLinkToken);
    },
    "Phase added",
  );
}

/** Drag-to-move and drag-to-resize on the schedule board. */
export async function updatePhaseDates(phaseId: string, startsOn: string, endsOn: string): Promise<ActionResult> {
  return attempt("updatePhaseDates", async () => {
    checkRange(startsOn, endsOn);
    const { phase, project } = await phaseForAction(phaseId);
    await getDb().update(schema.phases).set({ startsOn, endsOn }).where(eq(schema.phases.id, phase.id));
    await stretchProject(project, startsOn, endsOn);
    refreshRecord(project.clientLinkToken);
  });
}

/** Edit a phase's name and dates together, from its panel. */
export async function updatePhase(phaseId: string, input: { name: string; startsOn: string; endsOn: string }): Promise<ActionResult> {
  return attempt(
    "updatePhase",
    async () => {
      const name = input.name.trim().slice(0, 80);
      if (!name) throw new UserError("Give the phase a name.");
      checkRange(input.startsOn, input.endsOn);
      const { phase, project } = await phaseForAction(phaseId);
      await getDb().update(schema.phases).set({ name, startsOn: input.startsOn, endsOn: input.endsOn }).where(eq(schema.phases.id, phase.id));
      await stretchProject(project, input.startsOn, input.endsOn);
      refreshRecord(project.clientLinkToken);
    },
    "Phase saved",
  );
}

/** When work slips: moves this phase and every unfinished one after it, and the job's finish date with them. */
export async function shiftPhases(phaseId: string, days: number): Promise<ActionResult> {
  return attempt(
    "shiftPhases",
    async () => {
      if (!Number.isInteger(days) || !days || Math.abs(days) > 365) throw new UserError("Pick how many days to move.");
      const { phase, project } = await phaseForAction(phaseId);
      const db = getDb();
      const all = await db.select().from(schema.phases).where(eq(schema.phases.projectId, project.id));
      const from = phase.startsOn ?? "";
      const moving = all.filter((p) => p.startsOn && p.endsOn && (p.id === phase.id || (p.status !== "done" && p.startsOn >= from)));
      if (!moving.length) throw new UserError("Give the phase dates first.");
      const [first, ...rest] = moving.map((p) =>
        db.update(schema.phases).set({ startsOn: addDays(p.startsOn!, days), endsOn: addDays(p.endsOn!, days) }).where(eq(schema.phases.id, p.id)),
      );
      await db.batch([first, ...rest]);
      const moved = new Set(moving.map((p) => p.id));
      const last = all.reduce((m, p) => {
        const end = p.endsOn && moved.has(p.id) ? addDays(p.endsOn, days) : (p.endsOn ?? "");
        return end > m ? end : m;
      }, "");
      if (last) await db.update(schema.projects).set({ finishesOn: last }).where(eq(schema.projects.id, project.id));
      refreshRecord(project.clientLinkToken);
    },
    "Schedule moved",
  );
}
