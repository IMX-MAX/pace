"use server";

import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction } from "@/server/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type ClientInput = { name: string; email: string; phone: string };

export async function updateClient(clientId: string, input: ClientInput): Promise<ActionResult> {
  return attempt(
    "updateClient",
    async () => {
      const { org } = await memberForAction();
      const name = input.name.trim().slice(0, 80);
      if (!name) throw new UserError("Add the client's name.");
      const email = input.email.trim().toLowerCase().slice(0, 254) || null;
      if (email && !EMAIL.test(email)) throw new UserError("That email doesn't look right.");
      const phone = input.phone.trim().slice(0, 40) || null;
      const rows = await getDb()
        .update(schema.clients)
        .set({ name, email, phone })
        .where(and(eq(schema.clients.id, clientId), eq(schema.clients.organizationId, org.id)))
        .returning({ id: schema.clients.id });
      if (!rows.length) throw new UserError("That client doesn't exist anymore.");
      refreshRecord();
    },
    "Client saved",
  );
}

/** A client on file before there's a job for them. */
export async function createClient(_prev: ActionResult | null, form: FormData): Promise<ActionResult<{ id: string }>> {
  return attempt(
    "createClient",
    async () => {
      const { org } = await memberForAction();
      const name = String(form.get("name") ?? "").trim().slice(0, 80);
      if (!name) throw new UserError("Add the client's name.");
      const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254) || null;
      if (email && !EMAIL.test(email)) throw new UserError("That email doesn't look right.");
      const phone = String(form.get("phone") ?? "").trim().slice(0, 40) || null;
      const [row] = await getDb().insert(schema.clients).values({ organizationId: org.id, name, email, phone }).returning({ id: schema.clients.id });
      refreshRecord();
      return { id: row.id };
    },
    "Client added",
  );
}

/** Removes clients from the company. Their jobs stay, with no client attached. */
export async function deleteClients(ids: string[]): Promise<ActionResult> {
  return attempt(
    "deleteClients",
    async () => {
      const { org } = await memberForAction();
      const unique = [...new Set(ids)].filter(Boolean);
      if (!unique.length) throw new UserError("Pick at least one client.");
      const rows = await getDb()
        .delete(schema.clients)
        .where(and(inArray(schema.clients.id, unique), eq(schema.clients.organizationId, org.id)))
        .returning({ id: schema.clients.id });
      if (rows.length !== unique.length) throw new UserError("One of those clients doesn't exist anymore. Refresh and try again.");
      refreshRecord();
    },
    ids.length > 1 ? `Removed ${ids.length} clients` : "Client removed",
  );
}
