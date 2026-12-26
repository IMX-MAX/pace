"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { fmtDay } from "@/lib/dates";
import { sendClientPortalEmail } from "@/server/email";
import { day, pickIcon, requiredText, text, uuid } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

/** A choice with no price difference, e.g. a grout color. It can block a phase until the client picks. */
export async function askDecision(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("askDecision", async () => {
    const { project, org, member } = await projectForAction(String(form.get("projectId") ?? ""));
    const title = requiredText(form, "title", { label: "the question", max: 120 });
    const options = [...new Set((text(form, "options", { label: "the options", max: 400 }) ?? "").split(/[\n,]/).map((o) => o.trim()).filter(Boolean))];
    if (options.length < 2) throw new UserError("Give the client at least two options, separated by commas.");
    if (options.length > 8) throw new UserError("Keep it to eight options or fewer.");
    if (options.some((o) => o.length > 40)) throw new UserError("Each option is 40 characters max.");
    const blocksPhaseId = uuid(form, "blocksPhaseId");
    const dueOn = day(form, "dueOn", { label: "a due date" });
    const db = getDb();
    if (blocksPhaseId) {
      const [phase] = await db.select({ id: schema.phases.id }).from(schema.phases).where(and(eq(schema.phases.id, blocksPhaseId), eq(schema.phases.projectId, project.id))).limit(1);
      if (!phase) throw new UserError("That phase isn't on this job anymore.");
    }
    await db.insert(schema.decisions).values({ projectId: project.id, title, icon: pickIcon(form), options, blocksPhaseId, dueOn });
    const [client] = project.clientId
      ? await db.select({ name: schema.clients.name, email: schema.clients.email }).from(schema.clients).where(eq(schema.clients.id, project.clientId)).limit(1)
      : [];
    const dueLabel = dueOn ? fmtDay(dueOn) : undefined;
    const emailed = client?.email
      ? await sendClientPortalEmail({
          kind: "decision_requested",
          to: client.email,
          clientName: client.name,
          orgName: org.name,
          replyTo: org.email ?? member.email,
          projectName: project.name,
          subject: `Question for ${project.name}: ${title}`,
          heading: title,
          body: `${org.name} needs your pick on ${project.name}${dueLabel ? ` by ${dueLabel}` : ""}. Open your project link to choose an option.`,
          ctaLabel: "Pick an option",
          token: project.clientLinkToken,
          dueOn: dueLabel,
        })
      : false;
    refreshRecord(project.clientLinkToken);
    return { emailed };
  });
  return result.ok ? { ok: true, data: undefined, message: result.data.emailed ? "Question emailed to client" : "Question sent to the client link" } : result;
}

export async function withdrawDecision(decisionId: string): Promise<ActionResult> {
  return attempt("withdrawDecision", async () => {
    const { org } = await memberForAction();
    const db = getDb();
    const [row] = await db
      .select({ decision: schema.decisions, project: schema.projects })
      .from(schema.decisions)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.decisions.projectId))
      .where(and(eq(schema.decisions.id, decisionId), eq(schema.projects.organizationId, org.id)))
      .limit(1);
    if (!row) throw new UserError("That question doesn't exist anymore.");
    if (row.decision.decidedAt) throw new UserError("The client already answered this one.");
    await db.delete(schema.decisions).where(eq(schema.decisions.id, decisionId));
    refreshRecord(row.project.clientLinkToken);
  });
}
