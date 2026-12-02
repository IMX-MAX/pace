import "server-only";
import { asc, count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Every client in the company with how many jobs they have, for pickers and the Clients page. */
export async function loadClients(orgId: string) {
  return getDb()
    .select({ id: schema.clients.id, name: schema.clients.name, email: schema.clients.email, phone: schema.clients.phone, createdAt: schema.clients.createdAt, jobs: count(schema.projects.id) })
    .from(schema.clients)
    .leftJoin(schema.projects, eq(schema.projects.clientId, schema.clients.id))
    .where(eq(schema.clients.organizationId, orgId))
    .groupBy(schema.clients.id)
    .orderBy(asc(schema.clients.name));
}
