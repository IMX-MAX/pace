import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Progress invoices and final bills share one run of numbers per company: INV-1001, INV-1002… */
export async function nextInvoiceNumber(orgId: string): Promise<string> {
  const db = getDb();
  const top = (col: typeof schema.invoices.number | typeof schema.progressInvoices.number) => sql<number>`coalesce(max(nullif(regexp_replace(${col}, '\\D', '', 'g'), '')::int), 1000)`;
  const [[a], [b]] = await Promise.all([
    db.select({ n: top(schema.invoices.number) }).from(schema.invoices).innerJoin(schema.projects, eq(schema.projects.id, schema.invoices.projectId)).where(eq(schema.projects.organizationId, orgId)),
    db.select({ n: top(schema.progressInvoices.number) }).from(schema.progressInvoices).innerJoin(schema.projects, eq(schema.projects.id, schema.progressInvoices.projectId)).where(eq(schema.projects.organizationId, orgId)),
  ]);
  return `INV-${Math.max(Number(a.n), Number(b.n)) + 1}`;
}
