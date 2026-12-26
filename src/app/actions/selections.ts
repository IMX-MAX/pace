"use server";

import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb, schema } from "@/db";
import { parseCents } from "@/lib/money";
import { day, money, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

/** Asks the client to pick a finish. The allowance is what the quote already set aside for it. */
export async function askSelection(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "askSelection",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const db = getDb();
      const [approved] = await db.select({ id: schema.quotes.id }).from(schema.quotes).where(and(eq(schema.quotes.projectId, project.id), eq(schema.quotes.status, "approved"))).limit(1);
      if (!approved) throw new UserError("Selections start once the client approves the quote, because a pick can change the total.");
      const names = form.getAll("optionName").map((v) => String(v).trim());
      const prices = form.getAll("optionPrice").map((v) => String(v).trim());
      const options = names.flatMap((name, i) => {
        if (!name && !prices[i]) return [];
        if (!name) throw new UserError("Every option needs a name.");
        if (name.length > 80) throw new UserError("Option names are 80 characters max.");
        const priceCents = parseCents(prices[i] ?? "");
        if (priceCents === null || priceCents < 0 || priceCents > 100_000_000_00) throw new UserError(`Give "${name}" a price. Use 0 if it's included.`);
        return [{ name, priceCents }];
      });
      if (options.length < 2) throw new UserError("Give the client at least two options.");
      if (options.length > 6) throw new UserError("Keep it to six options or fewer.");
      if (new Set(options.map((o) => o.name.toLowerCase())).size !== options.length) throw new UserError("Two options have the same name.");
      const id = randomUUID();
      await db.batch([
        db.insert(schema.selections).values({
          id,
          projectId: project.id,
          title: requiredText(form, "title", { label: "what they're picking", max: 100 }),
          detail: text(form, "detail", { label: "the details", max: 400 }),
          allowanceCents: money(form, "allowance", { label: "the allowance" }),
          dueOn: day(form, "dueOn", { label: "the date it's needed by" }),
        }),
        db.insert(schema.selectionOptions).values(options.map((o, position) => ({ ...o, position, selectionId: id }))),
      ]);
      refreshRecord(project.clientLinkToken);
    },
    "Selection is on the client link",
  );
}

export async function withdrawSelection(id: string): Promise<ActionResult> {
  return attempt("withdrawSelection", async () => {
    const { org } = await memberForAction();
    const db = getDb();
    const [row] = await db
      .select({ s: schema.selections, token: schema.projects.clientLinkToken })
      .from(schema.selections)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.selections.projectId))
      .where(and(eq(schema.selections.id, id), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    if (!row) throw new UserError("That selection doesn't exist anymore.");
    if (row.s.decidedAt) throw new UserError("The client already picked this one.");
    await db.delete(schema.selections).where(eq(schema.selections.id, id));
    refreshRecord(row.token);
  });
}
