import "server-only";
import { and, asc, count, eq, gte, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { readPrefs } from "@/content/preferences";
import { getDb, schema } from "@/db";
import { addDays, APP_TIME_ZONE, dayInZone, daysBetween, fmtDayLong, fmtStampLong, toDay, todayString } from "@/lib/dates";
import { cents } from "@/lib/money";
import { MONTHLY_AI } from "./ai/usage";
import { appOrigin, sendAccountEmail } from "./email";
import { sendEvent } from "./loops";
import { loadQuote } from "./queries/project";
import { tellClient } from "./tell-client";

/* What Pace sends by the calendar. Each one looks for things that land on an exact day, so running once a day sends each email once,
   and the key on each send stops a repeat if the same day runs twice. Nothing about it is stored. */

const { projects, clients, organizations, members, invitations, phases, photos, dailyLogs, progressInvoices, quotes, changeOrders, decisions, selections, aiUsage } = schema;

/** A moment, as the calendar day it fell on for the contractor. */
const localDay = (at: unknown) => sql<string>`(${at} at time zone ${APP_TIME_ZONE})::date`;

/** Two days before a payment is due, then once more when it's three days late. */
async function billReminders(today: string) {
  const due = await getDb()
    .select({ bill: progressInvoices })
    .from(progressInvoices)
    .innerJoin(projects, eq(projects.id, progressInvoices.projectId))
    .where(and(eq(progressInvoices.status, "sent"), inArray(progressInvoices.dueOn, [addDays(today, 2), addDays(today, -3)]), ne(projects.status, "archived")));
  let sent = 0;
  for (const { bill } of due) {
    // They only just got the bill itself.
    if (daysBetween(dayInZone(bill.sentAt), today) < 3) continue;
    const ok = await tellClient(bill.projectId, "bill_reminder", { amount: cents(bill.amountCents), number: bill.number, title: bill.label, dueOn: fmtDayLong(bill.dueOn!), key: `bill-reminder:${bill.id}:${today}` });
    if (ok) sent++;
  }
  return sent;
}

/** Three days before the first day of work. */
async function workStarts(today: string) {
  const startsOn = addDays(today, 3);
  const db = getDb();
  const jobs = await db.select({ id: projects.id, finishesOn: projects.finishesOn }).from(projects).where(and(eq(projects.status, "active"), eq(projects.startsOn, startsOn)));
  let sent = 0;
  for (const job of jobs) {
    const [first] = await db.select({ name: phases.name }).from(phases).where(and(eq(phases.projectId, job.id), ne(phases.status, "done"))).orderBy(sql`${phases.startsOn} asc nulls last`, asc(phases.position)).limit(1);
    const ok = await tellClient(job.id, "work_starts", { title: first?.name ?? "", details: { startDate: fmtDayLong(startsOn, { weekday: true }), endDate: job.finishesOn ? fmtDayLong(job.finishesOn) : "" }, key: `starts:${job.id}:${startsOn}` });
    if (ok) sent++;
  }
  return sent;
}

async function admins(orgId: string) {
  return getDb().select({ name: members.name, email: members.email }).from(members).where(and(eq(members.organizationId, orgId), inArray(members.role, ["owner", "admin"])));
}

/** A quote sent five days ago that nobody has answered. */
async function quietQuotes(today: string) {
  const rows = await getDb()
    .select({ quote: quotes, project: { id: projects.id, name: projects.name }, client: clients.name, orgId: organizations.id, prefs: organizations.prefs })
    .from(quotes)
    .innerJoin(projects, eq(projects.id, quotes.projectId))
    .innerJoin(organizations, eq(organizations.id, projects.organizationId))
    .leftJoin(clients, eq(clients.id, projects.clientId))
    .where(and(inArray(quotes.status, ["sent", "viewed"]), eq(projects.status, "quoting"), eq(localDay(quotes.sentAt), addDays(today, -5))));
  let sent = 0;
  for (const r of rows) {
    if (!readPrefs(r.prefs).ownerEmails) continue;
    const quote = await loadQuote(r.project.id);
    if (quote?.id !== r.quote.id) continue;
    for (const to of await admins(r.orgId)) {
      const ok = await sendAccountEmail(
        "quote_quiet",
        to.email,
        {
          projectName: r.project.name,
          clientFirst: r.client?.trim().split(/\s+/)[0] ?? "your client",
          daysAgo: "5",
          amount: cents(quote.total),
          lastOpened: r.quote.viewedAt ? fmtStampLong(r.quote.viewedAt) : "Not yet",
          appUrl: `${appOrigin()}/app/projects/${r.project.id}`,
        },
        `quiet:${r.quote.id}:${to.email}`,
      );
      if (ok) sent++;
    }
  }
  return sent;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const listed = (all: string[]) => (all.length > 3 ? `${all.slice(0, 3).join("; ")} and ${all.length - 3} more` : all.join("; "));

/** Monday's look at the week, for people who have signed in within the last month. */
async function mondayWeek(today: string) {
  const db = getDb();
  const sunday = addDays(today, 6);
  const weekday = (d: string) => toDay(d).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long" });
  const people = await db.execute<{ org: string; name: string; email: string }>(sql`
    select m.organization_id::text as org, m.name, m.email from members m
    where m.role in ('owner', 'admin')
      and exists (select 1 from neon_auth.session s where s."userId"::text = m.user_id and s."updatedAt" > now() - interval '30 days')`);
  let sent = 0;
  for (const orgId of new Set(people.rows.map((p) => p.org))) {
    const [[org], jobs] = await Promise.all([
      db.select({ prefs: organizations.prefs }).from(organizations).where(eq(organizations.id, orgId)),
      db.select({ id: projects.id, name: projects.name, status: projects.status, finishesOn: projects.finishesOn }).from(projects).where(and(eq(projects.organizationId, orgId), inArray(projects.status, ["quoting", "active"]))),
    ]);
    const active = jobs.filter((j) => j.status === "active");
    if (!org || !readPrefs(org.prefs).ownerEmails || !active.length) continue;
    const ids = jobs.map((j) => j.id);
    const [starting, [openQuotes], [openChanges], [openQuestions], [openPicks], [due]] = await Promise.all([
      db.select({ name: phases.name, startsOn: phases.startsOn }).from(phases).where(and(inArray(phases.projectId, active.map((j) => j.id)), ne(phases.status, "done"), gte(phases.startsOn, today), lte(phases.startsOn, sunday))).orderBy(asc(phases.startsOn)),
      db.select({ n: count() }).from(quotes).where(and(inArray(quotes.projectId, ids), inArray(quotes.status, ["sent", "viewed"]))),
      db.select({ n: count() }).from(changeOrders).where(and(inArray(changeOrders.projectId, ids), eq(changeOrders.status, "pending"))),
      db.select({ n: count() }).from(decisions).where(and(inArray(decisions.projectId, ids), isNull(decisions.decidedAt))),
      db.select({ n: count() }).from(selections).where(and(inArray(selections.projectId, ids), isNull(selections.decidedAt))),
      db.select({ cents: sql<number>`coalesce(sum(${progressInvoices.amountCents}), 0)::int` }).from(progressInvoices).where(and(inArray(progressInvoices.projectId, ids), eq(progressInvoices.status, "sent"), lte(progressInvoices.dueOn, sunday))),
    ]);
    const questions = (readPrefs(org.prefs).decisions ? openQuestions.n : 0) + openPicks.n;
    const waiting = [openQuotes.n && plural(openQuotes.n, "quote"), openChanges.n && plural(openChanges.n, "change"), questions && plural(questions, "question")].filter(Boolean).join(", ");
    const details = {
      jobCount: plural(active.length, "job"),
      starting: listed(starting.map((p) => `${p.name}, ${weekday(p.startsOn!)}`)),
      finishing: listed(active.filter((j) => j.finishesOn && j.finishesOn >= today && j.finishesOn <= sunday).map((j) => `${j.name}, ${weekday(j.finishesOn!)}`)),
      waiting,
      dueIn: Number(due.cents) ? cents(Number(due.cents)) : "",
    };
    // Nothing starting, finishing, owed or waited on means nothing worth an email.
    if (!details.starting && !details.finishing && !details.waiting && !details.dueIn) continue;
    for (const p of people.rows.filter((x) => x.org === orgId)) {
      const ok = await sendAccountEmail("week", p.email, { ...details, contractorFirst: p.name.trim().split(/\s+/)[0] || p.name }, `week:${today}:${p.email}`);
      if (ok) sent++;
    }
  }
  return sent;
}

/** Three days before an unused invite runs out. */
async function invitesEnding(today: string) {
  const rows = await getDb()
    .select({ invite: invitations, org: organizations.name, inviter: members.name })
    .from(invitations)
    .innerJoin(organizations, eq(organizations.id, invitations.organizationId))
    .leftJoin(members, eq(members.id, invitations.invitedBy))
    .where(and(isNull(invitations.acceptedAt), eq(localDay(invitations.expiresAt), addDays(today, 3))));
  let sent = 0;
  for (const { invite, org, inviter } of rows) {
    const ok = await sendAccountEmail(
      "invite_reminder",
      invite.email,
      { orgName: org, inviterName: inviter ?? org, expiresOn: toDay(dayInZone(invite.expiresAt)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long" }), inviteUrl: `${appOrigin()}/invite/${invite.token}` },
      `invite-ends:${invite.id}:${today}`,
    );
    if (ok) sent++;
  }
  return sent;
}

/** The morning after a workspace passes 80% of its month. */
async function assistantAlmostUsed(today: string) {
  const month = today.slice(0, 7);
  const yesterday = addDays(today, -1);
  // On the 1st, yesterday belongs to a month that just ended.
  if (!yesterday.startsWith(month)) return 0;
  const mark = MONTHLY_AI * 0.8;
  const day = localDay(aiUsage.createdAt);
  const upTo = sql<number>`coalesce(sum(${aiUsage.units}) filter (where ${day} < ${today}), 0)::int`;
  const before = sql<number>`coalesce(sum(${aiUsage.units}) filter (where ${day} < ${yesterday}), 0)::int`;
  const rows = await getDb()
    .select({ orgId: aiUsage.organizationId, used: upTo })
    .from(aiUsage)
    .where(gte(day, `${month}-01`))
    .groupBy(aiUsage.organizationId)
    .having(and(gte(upTo, mark), sql`${before} < ${mark}`));
  const [y, m] = month.split("-").map(Number);
  const resetsOn = fmtDayLong(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`);
  let sent = 0;
  for (const r of rows) {
    const used = Math.min(Number(r.used), MONTHLY_AI);
    for (const to of await admins(r.orgId)) {
      const ok = await sendAccountEmail("usage", to.email, { percent: `${Math.floor((used / MONTHLY_AI) * 100)}%`, used: used.toLocaleString("en-US"), limit: MONTHLY_AI.toLocaleString("en-US"), resetsOn }, `usage:${r.orgId}:${month}:${to.email}`);
      if (ok) sent++;
    }
  }
  return sent;
}

/** Tells Loops who hasn't been in for 45 days. Loops decides what to write, and skips anyone who unsubscribed. */
async function goneQuiet(today: string) {
  const { rows } = await getDb().execute<{ id: string; email: string }>(sql`
    select m.user_id as id, m.email from members m
    join (select "userId"::text as id, max("updatedAt") as seen from neon_auth.session group by 1) s on s.id = m.user_id
    where ${localDay(sql`s.seen`)} = ${addDays(today, -45)}::date`);
  let sent = 0;
  for (const r of rows) if (await sendEvent({ userId: r.id, email: r.email, eventName: "gone_quiet", idempotencyKey: `quiet-user:${r.id}:${today}` })) sent++;
  return sent;
}

/** Friday's update: only for jobs with new photos or shared daily logs this week. */
async function weeklyUpdates(today: string) {
  const db = getDb();
  const since = addDays(today, -6);
  const jobs = await db
    .select({ id: projects.id, finishesOn: projects.finishesOn, prefs: organizations.prefs, showPhotos: organizations.portalShowPhotos })
    .from(projects)
    .innerJoin(organizations, eq(organizations.id, projects.organizationId))
    .where(eq(projects.status, "active"));
  let sent = 0;
  for (const job of jobs) {
    const prefs = readPrefs(job.prefs);
    if (!prefs.clientWeekly) continue;
    const [[{ n: added }], [log], plan] = await Promise.all([
      db.select({ n: count() }).from(photos).where(and(eq(photos.projectId, job.id), gte(localDay(photos.createdAt), since))),
      db.select({ work: dailyLogs.work }).from(dailyLogs).where(and(eq(dailyLogs.projectId, job.id), eq(dailyLogs.shared, true), gte(dailyLogs.day, since))).orderBy(sql`${dailyLogs.day} desc, ${dailyLogs.createdAt} desc`).limit(1),
      db.select().from(phases).where(eq(phases.projectId, job.id)).orderBy(asc(phases.position)),
    ]);
    // Photos the workspace keeps off the client link aren't news to the client.
    const shown = prefs.photos && job.showPhotos ? added : 0;
    if (!shown && !log) continue;
    const next = plan.find((p) => p.status === "next") ?? plan.find((p) => p.status === "todo");
    const note = log?.work.trim() ?? "";
    const ok = await tellClient(job.id, "weekly_update", {
      note: note.length > 400 ? `${note.slice(0, 400).trimEnd()}…` : note,
      details: {
        doneThisWeek: plan.filter((p) => p.status === "done" && p.endsOn && p.endsOn >= since && p.endsOn <= today).map((p) => p.name).join(", "),
        nextUp: next ? (next.startsOn && next.startsOn > today ? `${next.name}, ${fmtDayLong(next.startsOn)}` : next.name) : "",
        photoCount: shown ? String(shown) : "",
        endDate: job.finishesOn ? fmtDayLong(job.finishesOn) : "",
      },
      key: `weekly:${job.id}:${today}`,
    });
    if (ok) sent++;
  }
  return sent;
}

async function each(today: string, jobs: Record<string, (today: string) => Promise<number>>) {
  const out: Record<string, number | "failed"> = {};
  // One after another: Loops takes ten sends a second, and one failing shouldn't stop the rest.
  for (const [name, job] of Object.entries(jobs)) {
    out[name] = await job(today).catch((error: unknown) => {
      console.error("[daily]", name, error);
      return "failed" as const;
    });
  }
  return out;
}

export const RUNS = {
  daily: () => {
    const today = todayString();
    const monday = toDay(today).getUTCDay() === 1;
    return each(today, { billReminders, workStarts, quietQuotes, invitesEnding, assistantAlmostUsed, goneQuiet, ...(monday ? { mondayWeek } : {}) });
  },
  friday: () => each(todayString(), { weeklyUpdates }),
};
