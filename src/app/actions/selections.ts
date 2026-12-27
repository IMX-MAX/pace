"use server";

import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb, schema } from "@/db";
import { fmtDay } from "@/lib/dates";
import { cents, MAX_CENTS, parseCents } from "@/lib/money";
import { sendClientPortalEmail } from "@/server/email";
import { day, money, requiredText, text } from "@/server/form";
import { pictureType } from "@/server/product-page";
import { publicUrl } from "@/server/public-fetch";
import { refuseAfterFinalBill } from "@/server/final-bill";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const MAX_PICTURE = 700 * 1024;

/** Asks the client to pick a finish. The allowance is what the quote already set aside for it. */
export async function askSelection(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("askSelection", async () => {
    const { project, org, member } = await projectForAction(String(form.get("projectId") ?? ""));
    const db = getDb();
    const [approved] = await db.select({ id: schema.quotes.id }).from(schema.quotes).where(and(eq(schema.quotes.projectId, project.id), eq(schema.quotes.status, "approved"))).limit(1);
    if (!approved) throw new UserError("Selections start once the client approves the quote, because a pick can change the total.");
    await refuseAfterFinalBill(project.id);
    const names = form.getAll("optionName").map((v) => String(v).trim());
    const prices = form.getAll("optionPrice").map((v) => String(v).trim());
    const links = form.getAll("optionUrl").map((v) => String(v).trim());
    const shots = form.getAll("optionPhoto");
    const files = await Promise.all(
      names.map(async (_, i) => {
        const file = shots[i];
        if (!(file instanceof File) || !file.size) return {};
        if (file.size > MAX_PICTURE) throw new UserError("One of those photos is too big. Try a smaller one.");
        const imageData = Buffer.from(await file.arrayBuffer());
        const imageType = pictureType(imageData);
        if (!imageType || imageType === "image/avif") throw new UserError("Photos need to be JPEG, PNG or WebP.");
        return { imageData, imageType };
      }),
    );
    const options = names.flatMap((name, i) => {
      if (!name && !prices[i] && !links[i] && !files[i].imageData) return [];
      if (!name) throw new UserError("Every option needs a name.");
      if (name.length > 80) throw new UserError("Option names are 80 characters max.");
      const priceCents = parseCents(prices[i] ?? "");
      if (priceCents === null || priceCents < 0 || priceCents > MAX_CENTS) throw new UserError(`Give "${name}" a price. Use 0 if it's included.`);
      const url = links[i] ? publicUrl(links[i])?.href : null;
      if (url === undefined) throw new UserError(`The link for "${name}" doesn't look right. Copy it again, or clear it.`);
      return [{ name, priceCents, url, imageData: null, imageType: null, ...files[i] }];
    });
    if (options.length < 2) throw new UserError("Give the client at least two options.");
    if (options.length > 6) throw new UserError("Keep it to six options or fewer.");
    if (new Set(options.map((o) => o.name.toLowerCase())).size !== options.length) throw new UserError("Two options have the same name.");
    const id = randomUUID();
    const title = requiredText(form, "title", { label: "what they're picking", max: 100 });
    const allowanceCents = money(form, "allowance", { label: "the allowance" });
    const dueOn = day(form, "dueOn", { label: "the date it's needed by" });
    await db.batch([
      db.insert(schema.selections).values({
        id,
        projectId: project.id,
        title,
        detail: text(form, "detail", { label: "the details", max: 400 }),
        allowanceCents,
        dueOn,
      }),
      db.insert(schema.selectionOptions).values(options.map((o, position) => ({ ...o, position, selectionId: id }))),
    ]);
    const [client] = project.clientId
      ? await db.select({ name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1)
      : [];
    const dueLabel = dueOn ? fmtDay(dueOn) : undefined;
    const emailed = client?.email
      ? await sendClientPortalEmail({
          kind: "selection_requested",
          to: client.email,
          clientName: client.name,
          org,
          replyTo: org.email ?? member.email,
          projectName: project.name,
          subject: `Time to pick: ${title}`,
          heading: `Time to pick: ${title}.`,
          body: `${org.name} added a few options for ${project.name}, with ${cents(allowanceCents)} in your budget. ${dueLabel ? `Pick one by ${dueLabel}.` : "Pick the one you like."}`,
          title,
          ctaLabel: "See the options",
          token: project.clientLinkToken,
          amount: cents(allowanceCents),
          dueOn: dueLabel,
        })
      : false;
    refreshRecord(project.clientLinkToken);
    return { emailed };
  });
  return result.ok ? { ok: true, data: undefined, message: result.data.emailed ? "Selection emailed to client" : "Selection is on the client link" } : result;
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
