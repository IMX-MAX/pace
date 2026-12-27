import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { taxOn } from "../totals";
import { loadArchived, loadOrg } from "./org";

/** One client with their jobs, money and recent history. Nothing private (costs, notes) is read here. */
export async function loadClientDetail(orgId: string, clientId: string, today: string) {
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return null;
  const db = getDb();
  const [client] = await db.select().from(schema.clients).where(and(eq(schema.clients.id, clientId), eq(schema.clients.organizationId, orgId))).limit(1);
  if (!client) return null;
  const [open, archived] = await Promise.all([loadOrg(orgId, today), loadArchived(orgId)]);
  const jobs = open.filter((j) => j.project.clientId === clientId);
  const old = archived.filter((a) => a.project.clientId === clientId).map((a) => a.project);
  const ids = jobs.map((j) => j.project.id);
  const payments = ids.length ? await db.select().from(schema.payments).where(inArray(schema.payments.projectId, ids)).orderBy(desc(schema.payments.receivedOn)) : [];

  const money = jobs.map((j) => {
    const approved = j.quote?.status === "approved";
    const agreed = approved ? j.totals.agreed + taxOn(j.totals.agreed, j.quote!.taxRateBps) : 0;
    const paid = payments.filter((p) => p.projectId === j.project.id).reduce((a, p) => a + p.amountCents, 0);
    return { job: j, agreed, paid, taxed: approved && j.quote!.taxRateBps > 0 };
  });
  return { client, jobs: money, archived: old, payments };
}
