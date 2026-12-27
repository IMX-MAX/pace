import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { dayInZone } from "@/lib/dates";
import { costOf, workedMinutes } from "@/lib/hours";

const t = schema.timeEntries;
type Entry = typeof t.$inferSelect;

/**
 * Finished hours show up as a labour cost on the job. The cost is always worked out again from the entry,
 * so editing hours moves the job's spending with them.
 */
export async function syncCost(e: Entry) {
  const db = getDb();
  const c = schema.jobCosts;
  const minutes = workedMinutes(e);
  if (!e.endedAt || !e.hourlyCostCents || !minutes) {
    await db.delete(c).where(eq(c.timeEntryId, e.id));
    return;
  }
  const values = { projectId: e.projectId, kind: "labour" as const, vendor: e.memberName, amountCents: costOf(minutes, e.hourlyCostCents), incurredOn: dayInZone(e.startedAt), sectionId: e.sectionId, note: null };
  await db.insert(c).values({ ...values, timeEntryId: e.id }).onConflictDoUpdate({ target: c.timeEntryId, set: values });
}

export async function runningEntry(memberId: string) {
  const [row] = await getDb().select().from(t).where(and(eq(t.memberId, memberId), isNull(t.endedAt))).limit(1);
  return row ?? null;
}

/** Stops a clock at `at`, closing a break if one is open. Returns null if it was already stopped. */
export async function stopEntry(e: Entry, at: Date, note?: string | null) {
  const resting = e.breakStartedAt && at > e.breakStartedAt ? Math.round((at.getTime() - e.breakStartedAt.getTime()) / 60_000) : 0;
  const [done] = await getDb()
    .update(t)
    .set({ endedAt: at, breakMinutes: e.breakMinutes + resting, breakStartedAt: null, ...(note ? { note } : {}) })
    .where(and(eq(t.id, e.id), isNull(t.endedAt)))
    .returning();
  // Started by mistake and stopped again: there is nothing worth keeping.
  if (done && workedMinutes(done) < 1) {
    await getDb().delete(t).where(eq(t.id, done.id));
    return done;
  }
  if (done) await syncCost(done);
  return done ?? null;
}

/** The first time a person gets an hourly cost, their finished hours so far are costed with it. */
export async function costPastHours(memberId: string, hourlyCostCents: number) {
  const rows = await getDb().update(t).set({ hourlyCostCents }).where(and(eq(t.memberId, memberId), isNull(t.hourlyCostCents))).returning();
  for (let i = 0; i < rows.length; i += 20) await Promise.all(rows.slice(i, i + 20).map(syncCost));
}

/** Whether a stretch of work would sit on top of another one for the same person. */
export async function overlaps(memberId: string, from: Date, to: Date, exceptId?: string) {
  const [hit] = await getDb()
    .select({ id: t.id })
    .from(t)
    .where(and(eq(t.memberId, memberId), sql`${t.startedAt} < ${to.toISOString()}::timestamptz`, sql`coalesce(${t.endedAt}, now()) > ${from.toISOString()}::timestamptz`, exceptId ? sql`${t.id} <> ${exceptId}` : undefined))
    .limit(1);
  return Boolean(hit);
}
