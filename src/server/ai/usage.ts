import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { APP_TIME_ZONE } from "@/lib/dates";
import { UserError } from "@/server/result";

export type AiKind = (typeof schema.aiUsage.$inferSelect)["kind"];
/** What each workspace can use in a month: a question, a minute of talking or a receipt each count as one. */
export const MONTHLY_AI = 1000;
const PER_MINUTE = 15;

const { aiUsage } = schema;
const monthStart = sql`date_trunc('month', now() at time zone ${APP_TIME_ZONE}) at time zone ${APP_TIME_ZONE}`;

export async function loadAiUsage(orgId: string) {
  const rows = await getDb()
    .select({ kind: aiUsage.kind, units: sql<number>`sum(${aiUsage.units})::int`, lately: sql<number>`(count(*) filter (where ${aiUsage.createdAt} > now() - interval '1 minute'))::int` })
    .from(aiUsage)
    .where(and(eq(aiUsage.organizationId, orgId), gte(aiUsage.createdAt, monthStart)))
    .groupBy(aiUsage.kind);
  const of = (k: AiKind) => Number(rows.find((r) => r.kind === k)?.units ?? 0);
  return { assistant: of("assistant"), voice: of("voice"), receipt: of("receipt"), total: rows.reduce((a, r) => a + Number(r.units), 0), lately: rows.reduce((a, r) => a + Number(r.lately), 0) };
}

/** Call before asking the model anything. */
export async function checkAllowance(orgId: string) {
  const used = await loadAiUsage(orgId);
  if (used.total >= MONTHLY_AI) throw new UserError("Your workspace has used this month's AI allowance. It starts fresh on the 1st.");
  if (used.lately >= PER_MINUTE) throw new UserError("That's a lot at once. Give it a minute, then try again.");
}

export async function recordUse(orgId: string, kind: AiKind, units = 1) {
  await getDb().insert(aiUsage).values({ organizationId: orgId, kind, units: Math.max(1, Math.ceil(units)) });
}
