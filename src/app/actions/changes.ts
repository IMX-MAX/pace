"use server";

import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { cents } from "@/lib/money";
import { sendClientPortalEmail } from "@/server/email";
import { int, money, pickIcon, requiredText, text } from "@/server/form";
import { refuseAfterFinalBill } from "@/server/final-bill";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { reopenSelection } from "@/server/selections";
import { memberForAction, projectForAction } from "@/server/session";

/** CO numbers count up per job. The unique index catches a race and we retry once. */
export async function sendChange(_prev: ActionResult | null, form: FormData): Promise<ActionResult<{ number: number; emailed: boolean }>> {
  return attempt("sendChange", async () => {
    const { project, org, member } = await projectForAction(String(form.get("projectId") ?? ""));
    const db = getDb();
    const [approved] = await db
      .select({ id: schema.quotes.id })
      .from(schema.quotes)
      .where(and(eq(schema.quotes.projectId, project.id), eq(schema.quotes.status, "approved")))
      .limit(1);
    if (!approved) throw new UserError("Changes start once the client approves the quote. Until then, edit the quote itself.");
    await refuseAfterFinalBill(project.id);
    const values = {
      projectId: project.id,
      title: requiredText(form, "title", { label: "what's changing", max: 120 }),
      icon: pickIcon(form),
      description: text(form, "description", { label: "the details", max: 600 }),
      amountCents: money(form, "amount", { label: "the price difference", allowNegative: true }),
      scheduleDays: int(form, "days", { label: "the extra days", min: -60, max: 120 }),
    };
    const insert = () =>
      db
        .insert(schema.changeOrders)
        .values({ ...values, number: sql`(select coalesce(max(${schema.changeOrders.number}), 0) + 1 from ${schema.changeOrders} where ${schema.changeOrders.projectId} = ${project.id})` })
        .returning({ number: schema.changeOrders.number });
    let rows;
    try {
      rows = await insert();
    } catch {
      rows = await insert();
    }
    const number = rows[0].number;
    const [client] = project.clientId
      ? await db.select({ name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1)
      : [];
    const amount = cents(values.amountCents, { sign: true });
    const days = Math.abs(values.scheduleDays);
    const finish = days ? `${days} ${days === 1 ? "day" : "days"} ${values.scheduleDays > 0 ? "later" : "sooner"}` : "Stays the same";
    const emailed = client?.email
      ? await sendClientPortalEmail({
          kind: "change_sent",
          to: client.email,
          clientName: client.name,
          org,
          replyTo: org.email ?? member.email,
          projectName: project.name,
          subject: `A change to approve: ${values.title}`,
          heading: "There's a change to look at.",
          body: `${org.name} would like your OK on a change to ${project.name}: ${values.title}. They won't start on it until you say yes.`,
          title: values.title,
          number: `CO-${number}`,
          note: finish,
          ctaLabel: "Say yes or no",
          token: project.clientLinkToken,
          amount,
        })
      : false;
    refreshRecord(project.clientLinkToken);
    return { number, emailed };
  });
}

export async function withdrawChange(changeId: string): Promise<ActionResult> {
  return attempt("withdrawChange", async () => {
    const { org } = await memberForAction();
    const db = getDb();
    const [row] = await db
      .select({ change: schema.changeOrders, project: schema.projects })
      .from(schema.changeOrders)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.changeOrders.projectId))
      .where(and(eq(schema.changeOrders.id, changeId), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    if (!row) throw new UserError("That change doesn't exist anymore.");
    if (row.change.status !== "pending") throw new UserError(`CO-${row.change.number} was already ${row.change.status}.`);
    await db.update(schema.changeOrders).set({ status: "withdrawn", decidedAt: new Date() }).where(and(eq(schema.changeOrders.id, changeId), eq(schema.changeOrders.status, "pending")));
    await reopenSelection(changeId);
    refreshRecord(row.project.clientLinkToken);
  });
}
