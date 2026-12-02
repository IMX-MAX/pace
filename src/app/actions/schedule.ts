"use server";

import { and, eq, max, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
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
