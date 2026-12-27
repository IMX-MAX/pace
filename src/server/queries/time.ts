import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { addDays, dayInZone } from "@/lib/dates";
import { atZone } from "@/lib/hours";

const t = schema.timeEntries;

/** Jobs a person can clock in to, with the parts of the work on each. Names only: crew see this list. */
export async function loadClockJobs(orgId: string) {
  const db = getDb();
  const p = schema.projects;
  const jobs = await db
    .select({ id: p.id, name: p.name, address: p.address, status: p.status, client: schema.clients.name })
    .from(p)
    .leftJoin(schema.clients, eq(schema.clients.id, p.clientId))
    .where(and(eq(p.organizationId, orgId), inArray(p.status, ["active", "quoting"])))
    .orderBy(sql`(${p.status} = 'active') desc`, asc(p.name));
  const sections = jobs.length
    ? await db
        .select({ id: schema.quoteSections.id, title: schema.quoteSections.title, projectId: schema.quotes.projectId })
        .from(schema.quoteSections)
        .innerJoin(schema.quotes, eq(schema.quotes.id, schema.quoteSections.quoteId))
        .where(and(inArray(schema.quotes.projectId, jobs.map((j) => j.id)), eq(schema.quotes.status, "approved")))
        .orderBy(asc(schema.quoteSections.position))
    : [];
  return jobs.map((j) => ({ ...j, client: j.client?.split(" ").at(-1) ?? null, sections: sections.filter((s) => s.projectId === j.id).map((s) => ({ id: s.id, title: s.title })) }));
}
export type ClockJob = Awaited<ReturnType<typeof loadClockJobs>>[number];

const columns = {
  id: t.id, projectId: t.projectId, job: schema.projects.name, memberId: t.memberId, memberName: t.memberName, sectionId: t.sectionId, section: schema.quoteSections.title,
  startedAt: t.startedAt, endedAt: t.endedAt, breakMinutes: t.breakMinutes, breakStartedAt: t.breakStartedAt, hourlyCostCents: t.hourlyCostCents, note: t.note,
};
const from = () => getDb().select(columns).from(t).innerJoin(schema.projects, eq(schema.projects.id, t.projectId)).leftJoin(schema.quoteSections, eq(schema.quoteSections.id, t.sectionId));

/** One week of hours, Monday to Sunday, plus any clock still running. One person's, or everyone's. */
export async function loadWeek(orgId: string, monday: string, memberId?: string) {
  const [a, b] = [atZone(monday, "00:00"), atZone(addDays(monday, 7), "00:00")];
  const rows = await from()
    .where(and(eq(t.organizationId, orgId), memberId ? eq(t.memberId, memberId) : undefined, or(isNull(t.endedAt), and(sql`${t.startedAt} >= ${a.toISOString()}::timestamptz`, sql`${t.startedAt} < ${b.toISOString()}::timestamptz`))))
    .orderBy(asc(t.startedAt));
  return rows.map((r) => ({ ...r, day: dayInZone(r.startedAt) }));
}
export type TimeRow = Awaited<ReturnType<typeof loadWeek>>[number];

/** Every clock running in the company, for the shell and the hours page. */
export async function loadOnTheClock(orgId: string) {
  const rows = await from().where(and(eq(t.organizationId, orgId), isNull(t.endedAt))).orderBy(asc(t.startedAt));
  return rows.map((r) => ({ memberId: r.memberId, name: r.memberName, job: r.job, projectId: r.projectId, section: r.section, sectionId: r.sectionId, startedAt: r.startedAt.toISOString(), breakMinutes: r.breakMinutes, breakStartedAt: r.breakStartedAt?.toISOString() ?? null, endedAt: null }));
}
export type Running = Awaited<ReturnType<typeof loadOnTheClock>>[number];

/** Everyone's hours on one job. */
export async function loadJobHours(projectId: string) {
  return from().where(eq(t.projectId, projectId)).orderBy(asc(t.startedAt));
}

/** Where someone last worked, so it's on top of the list tomorrow. */
export async function loadLastJob(memberId: string) {
  const [row] = await getDb().select({ id: t.projectId }).from(t).where(eq(t.memberId, memberId)).orderBy(desc(t.startedAt)).limit(1);
  return row?.id ?? null;
}
