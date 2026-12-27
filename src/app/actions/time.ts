"use server";

import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { readPrefs } from "@/content/preferences";
import { todayString } from "@/lib/dates";
import { atZone, forgotten, workedMinutes } from "@/lib/hours";
import { day, int, text, uuid } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { adminForAction, memberForAction, projectForAction } from "@/server/session";
import { costPastHours, overlaps, runningEntry, stopEntry, syncCost } from "@/server/time";
import { MAX_CENTS, parseCents } from "@/lib/money";

/* Anyone but a viewer can run their own clock. Owners and admins fix hours and see what they cost. */

const t = schema.timeEntries;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const RUNNING = "You're already on the clock. Stop or switch jobs first.";

async function workableJob(projectId: string) {
  const m = await projectForAction(projectId, { crew: true });
  if (!readPrefs(m.org.prefs).clock) throw new UserError("The time clock is turned off for your company.");
  if (m.project.status === "archived") throw new UserError("That job is archived. Pick another one.");
  return m;
}

async function sectionOn(projectId: string, sectionId: string | null | undefined) {
  if (!sectionId) return null;
  if (!/^[0-9a-f-]{36}$/i.test(sectionId)) throw new UserError("Pick what you're working on from the list.");
  const [row] = await getDb()
    .select({ id: schema.quoteSections.id })
    .from(schema.quoteSections)
    .innerJoin(schema.quotes, eq(schema.quotes.id, schema.quoteSections.quoteId))
    .where(and(eq(schema.quoteSections.id, sectionId), eq(schema.quotes.projectId, projectId), eq(schema.quotes.status, "approved")))
    .limit(1);
  if (!row) throw new UserError("That part of the work isn't on this job anymore.");
  return row.id;
}

async function start(projectId: string, sectionId?: string | null) {
  const { org, member, project } = await workableJob(projectId);
  const section = await sectionOn(project.id, sectionId);
  return () =>
    getDb()
      .insert(t)
      .values({ organizationId: org.id, projectId: project.id, memberId: member.id, memberName: member.name, sectionId: section, startedAt: new Date(), hourlyCostCents: member.hourlyCostCents })
      .onConflictDoNothing()
      .returning({ id: t.id });
}

async function mine() {
  const { member } = await memberForAction({ crew: true });
  const entry = await runningEntry(member.id);
  if (!entry) throw new UserError("You're not on the clock.");
  return entry;
}

export async function clockIn(projectId: string, sectionId?: string | null): Promise<ActionResult> {
  return attempt("clockIn", async () => {
    const [row] = await (await start(projectId, sectionId))();
    if (!row) throw new UserError(RUNNING);
    refreshRecord();
  }, "You're on the clock");
}

/** Stops this job and starts the next one with no gap. */
export async function switchJob(projectId: string, sectionId?: string | null): Promise<ActionResult> {
  return attempt("switchJob", async () => {
    const entry = await mine();
    if (forgotten(entry.startedAt, todayString())) throw new UserError("Say when you finished the last one first.");
    if (entry.projectId === projectId && entry.sectionId === (sectionId || null)) throw new UserError("You're already clocked in to that.");
    // Everything about the new job is checked before the old one is stopped.
    const go = await start(projectId, sectionId);
    await stopEntry(entry, new Date());
    const [row] = await go();
    if (!row) throw new UserError(RUNNING);
    refreshRecord();
  }, "Switched");
}

export async function toggleBreak(on: boolean): Promise<ActionResult> {
  return attempt("toggleBreak", async () => {
    const entry = await mine();
    const now = new Date();
    if (on === Boolean(entry.breakStartedAt)) return refreshRecord();
    const rest = entry.breakStartedAt ? Math.round((now.getTime() - entry.breakStartedAt.getTime()) / 60_000) : 0;
    await getDb().update(t).set({ breakStartedAt: on ? now : null, breakMinutes: entry.breakMinutes + rest }).where(and(eq(t.id, entry.id), isNull(t.endedAt)));
    refreshRecord();
  }, on ? "On a break" : "Back to work");
}

/** `finishedAt` is "YYYY-MM-DD HH:MM" when someone forgot to stop and is saying when they did. */
export async function clockOut(note?: string, finishedAt?: string): Promise<ActionResult> {
  let saved = true;
  const result = await attempt("clockOut", async () => {
    const entry = await mine();
    let at = new Date();
    if (finishedAt) {
      const [on, time] = finishedAt.split(" ");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || !TIME.test(time ?? "")) throw new UserError("Pick the time you finished.");
      at = atZone(on, time);
      if (at <= entry.startedAt) throw new UserError("That's before you started. Pick a later time.");
      if (at > new Date()) throw new UserError("That's still to come. Pick the time you finished.");
    } else if (forgotten(entry.startedAt, todayString())) throw new UserError("This has been running for a long time. Say when you finished.");
    const done = await stopEntry(entry, at, note?.trim().slice(0, 300));
    if (!done) throw new UserError("You're already off the clock.");
    saved = workedMinutes(done) >= 1;
    refreshRecord();
  });
  return result.ok ? { ...result, message: saved ? "Hours saved" : "That was under a minute, so there was nothing to save" } : result;
}

/** Adds hours by hand, or fixes an entry when the form carries its id. */
export async function saveHours(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt("saveHours", async () => {
    const { org } = await adminForAction();
    const id = uuid(form, "entryId");
    const db = getDb();
    const [entry] = id ? await db.select().from(t).where(and(eq(t.id, id), eq(t.organizationId, org.id))).limit(1) : [];
    if (id && !entry) throw new UserError("Those hours don't exist anymore.");
    const memberId = entry ? entry.memberId : uuid(form, "memberId");
    const [person] = memberId ? await db.select().from(schema.members).where(and(eq(schema.members.id, memberId), eq(schema.members.organizationId, org.id))).limit(1) : [];
    if (!entry && !person) throw new UserError("Pick who worked.");
    const projectId = uuid(form, "projectId");
    if (!projectId) throw new UserError("Pick a job.");
    const { project } = await projectForAction(projectId);
    const on = day(form, "day", { label: "the day", required: true })!;
    const [from, to] = [String(form.get("from") ?? ""), String(form.get("to") ?? "")];
    if (!TIME.test(from) || !TIME.test(to)) throw new UserError("Add a start and a finish time.");
    const startedAt = atZone(on, from);
    let endedAt = atZone(on, to);
    // A night shift finishes the next morning.
    if (endedAt <= startedAt) endedAt = new Date(endedAt.getTime() + 864e5);
    const minutes = (endedAt.getTime() - startedAt.getTime()) / 60_000;
    if (minutes > 16 * 60) throw new UserError("That's over 16 hours. Check the start and finish.");
    if (endedAt.getTime() > Date.now() + 60_000) throw new UserError("Those hours haven't happened yet.");
    const breakMinutes = int(form, "breakMinutes", { label: "the break", min: 0, max: 480 });
    if (breakMinutes >= minutes) throw new UserError("The break is longer than the shift.");
    if (memberId && (await overlaps(memberId, startedAt, endedAt, entry?.id))) throw new UserError(`${person?.name.split(" ")[0] ?? "They"} already ${person ? "has" : "have"} hours at that time. Fix those first.`);
    const sectionId = entry && entry.projectId === project.id ? entry.sectionId : null;
    const values = { projectId: project.id, sectionId, startedAt, endedAt, breakMinutes, breakStartedAt: null, note: text(form, "note", { label: "the note", max: 300 }), hourlyCostCents: entry?.hourlyCostCents ?? person?.hourlyCostCents ?? null };
    const [saved] = entry
      ? await db.update(t).set(values).where(eq(t.id, entry.id)).returning()
      : await db.insert(t).values({ ...values, organizationId: org.id, memberId: person.id, memberName: person.name }).returning();
    await syncCost(saved);
    refreshRecord();
  }, "Hours saved");
}

export async function deleteHours(id: string): Promise<ActionResult> {
  return attempt("deleteHours", async () => {
    const { org } = await adminForAction();
    const [gone] = await getDb().delete(t).where(and(eq(t.id, id), eq(t.organizationId, org.id))).returning({ id: t.id });
    if (!gone) throw new UserError("Those hours don't exist anymore.");
    refreshRecord();
  }, "Hours deleted");
}

/** What an hour of someone's work costs the company. An empty amount clears it for hours from now on. */
export async function setHourlyCost(memberId: string, amount: string): Promise<ActionResult> {
  return attempt("setHourlyCost", async () => {
    const { org } = await adminForAction();
    const cents = amount.trim() ? parseCents(amount) : null;
    if (amount.trim() && (cents === null || cents <= 0 || cents > Math.min(MAX_CENTS, 100_000))) throw new UserError("Add an hourly cost in dollars, like 45.");
    const db = getDb();
    const [person] = await db.update(schema.members).set({ hourlyCostCents: cents }).where(and(eq(schema.members.id, memberId), eq(schema.members.organizationId, org.id))).returning({ id: schema.members.id });
    if (!person) throw new UserError("They're not on the team anymore.");
    if (cents) await costPastHours(person.id, cents);
    refreshRecord();
  }, "Hourly cost saved");
}
