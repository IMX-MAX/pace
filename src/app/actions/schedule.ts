"use server";

import { and, eq, inArray, max, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { addDays, fmtDayLong } from "@/lib/dates";
import { day, pickIcon, requiredText } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";
import { portalEmailReady } from "@/server/email";
import { tellClient } from "@/server/tell-client";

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

/** A finish date the client was counting on that just moved, so the schedule can offer to tell them. */
export type Moved = { projectId: string; from: string; to: string; client: string } | null;

async function finishMoved(project: typeof schema.projects.$inferSelect, to: string | null | undefined): Promise<Moved> {
  if (project.status !== "active" || !project.finishesOn || !to || to === project.finishesOn || !project.clientId || !portalEmailReady("dates_moved")) return null;
  const [client] = await getDb().select({ name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1);
  return client?.email ? { projectId: project.id, from: project.finishesOn, to, client: client.name.trim().split(/\s+/)[0] } : null;
}

/** Emails the client the new finish date. `from` is the one they knew. */
export async function emailNewDates(projectId: string, from: string): Promise<ActionResult> {
  return attempt(
    "emailNewDates",
    async () => {
      if (!DAY.test(from) || Number.isNaN(Date.parse(from))) throw new UserError("Those dates don't look right.");
      const { project } = await projectForAction(projectId);
      if (!project.finishesOn) throw new UserError("This job has no finish date yet.");
      const sent = await tellClient(project.id, "dates_moved", { details: { endDate: fmtDayLong(project.finishesOn), oldDate: from === project.finishesOn ? "" : fmtDayLong(from) }, key: `dates:${project.id}:${from}:${project.finishesOn}` });
      if (!sent) throw new UserError("We couldn't send that email. Your client can still see the new dates on their link.");
    },
    "New dates emailed",
  );
}

async function stretchProject(project: typeof schema.projects.$inferSelect, startsOn: string, endsOn: string) {
  const set: Partial<typeof schema.projects.$inferInsert> = {};
  if (!project.finishesOn || endsOn > project.finishesOn) set.finishesOn = endsOn;
  if (!project.startsOn || startsOn < project.startsOn) set.startsOn = startsOn;
  if (Object.keys(set).length) await getDb().update(schema.projects).set(set).where(eq(schema.projects.id, project.id));
  return set.finishesOn;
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
export async function updatePhaseDates(phaseId: string, startsOn: string, endsOn: string): Promise<ActionResult<Moved>> {
  return attempt("updatePhaseDates", async () => {
    checkRange(startsOn, endsOn);
    const { phase, project } = await phaseForAction(phaseId);
    await getDb().update(schema.phases).set({ startsOn, endsOn }).where(eq(schema.phases.id, phase.id));
    const finish = await stretchProject(project, startsOn, endsOn);
    refreshRecord(project.clientLinkToken);
    return finishMoved(project, finish);
  });
}

/** Edit a phase's name and dates together, from its panel. */
export async function updatePhase(phaseId: string, input: { name: string; startsOn: string; endsOn: string }): Promise<ActionResult<Moved>> {
  return attempt(
    "updatePhase",
    async () => {
      const name = input.name.trim().slice(0, 80);
      if (!name) throw new UserError("Give the phase a name.");
      checkRange(input.startsOn, input.endsOn);
      const { phase, project } = await phaseForAction(phaseId);
      await getDb().update(schema.phases).set({ name, startsOn: input.startsOn, endsOn: input.endsOn }).where(eq(schema.phases.id, phase.id));
      const finish = await stretchProject(project, input.startsOn, input.endsOn);
      refreshRecord(project.clientLinkToken);
      return finishMoved(project, finish);
    },
    "Phase saved",
  );
}

/** When work slips: moves this phase and every unfinished one after it, and the job's finish date with them. */
export async function shiftPhases(phaseId: string, days: number): Promise<ActionResult<Moved>> {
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
      return finishMoved(project, last);
    },
    "Schedule moved",
  );
}

/** The same change to several phases at once: remove them, mark them, or move them some days. Only this company's phases are touched. */
export async function changePhases(ids: string[], change: { remove: true } | { status: "todo" | "done" } | { by: number }): Promise<ActionResult<Moved>> {
  return attempt("changePhases", async () => {
    const { org } = await memberForAction();
    if (!Array.isArray(ids) || !ids.length || ids.length > 300 || ids.some((id) => !/^[0-9a-f-]{36}$/i.test(String(id)))) throw new UserError("Select some phases first.");
    const p = schema.phases;
    const db = getDb();
    const rows = await db
      .select({ phase: p, project: schema.projects })
      .from(p)
      .innerJoin(schema.projects, eq(schema.projects.id, p.projectId))
      .where(and(inArray(p.id, [...new Set(ids)]), eq(schema.projects.organizationId, org.id)));
    if (!rows.length) throw new UserError("Those phases don't exist anymore.");
    const mine = rows.map((r) => r.phase.id);
    const projects = [...new Map(rows.map((r) => [r.project.id, r.project])).values()];
    let moved: Moved = null;

    if ("remove" in change) await db.delete(p).where(inArray(p.id, mine));
    else if ("status" in change) {
      if (change.status !== "todo" && change.status !== "done") throw new UserError("That isn't a phase status.");
      await db.update(p).set({ status: change.status }).where(inArray(p.id, mine));
    } else {
      const { by } = change;
      if (!Number.isInteger(by) || !by || Math.abs(by) > 365) throw new UserError("Pick how many days to move.");
      const dated = rows.filter((r) => r.phase.startsOn);
      if (!dated.length) throw new UserError("Give the phases dates first.");
      const [first, ...rest] = dated.map(({ phase }) => db.update(p).set({ startsOn: addDays(phase.startsOn!, by), endsOn: addDays(phase.endsOn ?? phase.startsOn!, by) }).where(eq(p.id, phase.id)));
      await db.batch([first, ...rest]);
      const all = await db.select({ projectId: p.projectId, startsOn: p.startsOn, endsOn: p.endsOn }).from(p).where(inArray(p.projectId, projects.map((x) => x.id)));
      for (const project of projects) {
        const its = all.filter((x) => x.projectId === project.id && x.startsOn);
        const finishesOn = its.reduce((m, x) => ((x.endsOn ?? x.startsOn!) > m ? (x.endsOn ?? x.startsOn!) : m), "");
        const startsOn = its.reduce((m, x) => (x.startsOn! < m ? x.startsOn! : m), project.startsOn ?? "9999");
        if (finishesOn) await db.update(schema.projects).set({ finishesOn, startsOn }).where(eq(schema.projects.id, project.id));
        // With one job selected, its client can be told. Several at once would be a pile of prompts.
        if (projects.length === 1) moved = await finishMoved(project, finishesOn);
      }
    }
    for (const project of projects) refreshRecord(project.clientLinkToken);
    return moved;
  }, "remove" in change ? `${ids.length} ${ids.length === 1 ? "phase" : "phases"} deleted` : undefined);
}
