import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { APP_TIME_ZONE } from "@/lib/dates";
import { UserError } from "@/server/result";

export type AiKind = (typeof schema.aiUsage.$inferSelect)["kind"];
/** What each workspace can use in a month: a question, a minute of talking, a receipt or a job banner each count as one. */
export const MONTHLY_AI = 1000;
/** Tries, whether or not they worked, so nothing stuck in a loop can keep going. */
const PER_MINUTE = 15;
const PER_DAY = 200;

const { aiUsage } = schema;
const monthStart = sql`date_trunc('month', now() at time zone ${APP_TIME_ZONE}) at time zone ${APP_TIME_ZONE}`;

export async function loadAiUsage(orgId: string) {
  const rows = await getDb()
    .select({ kind: aiUsage.kind, units: sql<number>`sum(${aiUsage.units})::int` })
    .from(aiUsage)
    .where(and(eq(aiUsage.organizationId, orgId), gte(aiUsage.createdAt, monthStart)))
    .groupBy(aiUsage.kind);
  const of = (k: AiKind) => Number(rows.find((r) => r.kind === k)?.units ?? 0);
  return { assistant: of("assistant"), voice: of("voice"), receipt: of("receipt"), art: of("art"), total: rows.reduce((a, r) => a + Number(r.units), 0) };
}

const SPENT = "Your workspace has used this month's AI allowance. It starts fresh on the 1st.";

/**
 * Runs one use of the AI against the workspace's allowance. The use is taken before the model is asked, one request at a time
 * per workspace, so asking many times at once can't get past it. A use that fails costs nothing but still counts toward the pace.
 * `work` can say what it really took once it knows, like the minutes in a recording.
 */
export async function metered<T>(orgId: string, kind: AiKind, work: (took: (units: number) => void) => Promise<T>): Promise<T> {
  const db = getDb();
  const [, taken] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtext(${`ai:${orgId}`}))`),
    db.execute<{ id: string }>(sql`
      insert into ai_usage (organization_id, kind, units)
      select ${orgId}::uuid, ${kind}, 1
      where (select coalesce(sum(units), 0) from ai_usage where organization_id = ${orgId}::uuid and created_at >= ${monthStart}) < ${MONTHLY_AI}
        and (select count(*) from ai_usage where organization_id = ${orgId}::uuid and created_at > now() - interval '1 minute') < ${PER_MINUTE}
        and (select count(*) from ai_usage where organization_id = ${orgId}::uuid and created_at > now() - interval '1 day') < ${PER_DAY}
      returning id`),
  ]);
  const id = taken.rows[0]?.id;
  if (!id) {
    if ((await loadAiUsage(orgId)).total >= MONTHLY_AI) throw new UserError(SPENT);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(aiUsage).where(and(eq(aiUsage.organizationId, orgId), gte(aiUsage.createdAt, sql`now() - interval '1 day'`)));
    throw new UserError(Number(n) >= PER_DAY ? "Your workspace has used a lot of AI today. Try again tomorrow." : "That's a lot at once. Give it a minute, then try again.");
  }
  let units = 1;
  try {
    return await work((n) => (units = Math.max(1, Math.ceil(n))));
  } catch (error) {
    units = 0;
    throw error;
  } finally {
    if (units !== 1) await db.update(aiUsage).set({ units }).where(eq(aiUsage.id, id)).catch((e: unknown) => console.error("[ai] usage", e));
  }
}
