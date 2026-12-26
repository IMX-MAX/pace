import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export async function loadTeam(orgId: string) {
  return getDb().select({ id: schema.members.id, name: schema.members.name }).from(schema.members).where(eq(schema.members.organizationId, orgId)).orderBy(asc(schema.members.createdAt));
}
