"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { WEATHER } from "@/content/worksite";
import { todayString } from "@/lib/dates";
import { MAX_COMMENT, postComment } from "@/server/comments";
import { day, int, requiredText, text, uuid } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

async function owned(id: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ log: schema.dailyLogs, token: schema.projects.clientLinkToken })
    .from(schema.dailyLogs)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.dailyLogs.projectId))
    .where(and(eq(schema.dailyLogs.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That log doesn't exist anymore.");
  return row;
}

/** Adds a day, or updates it when the form carries a log id. */
export async function saveLog(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "saveLog",
    async () => {
      const who = await projectForAction(String(form.get("projectId") ?? ""));
      const { project, member } = who;
      const weather = String(form.get("weather") ?? "");
      const on = day(form, "day", { label: "the day" }) ?? todayString();
      if (on > todayString()) throw new UserError("A log is for a day that has happened. Pick today or earlier.");
      const values = {
        day: on,
        crew: int(form, "crew", { label: "the crew size", min: 0, max: 99 }),
        weather: (WEATHER as readonly string[]).includes(weather) ? weather : null,
        work: requiredText(form, "work", { label: "what got done", max: 1200 }),
        delays: text(form, "delays", { label: "the delays", max: 400 }),
        shared: form.get("shared") === "on",
      };
      const id = uuid(form, "logId");
      const db = getDb();
      if (id) {
        const { log } = await owned(id);
        if (log.projectId !== project.id) throw new UserError("That log belongs to another job.");
        await db.update(schema.dailyLogs).set(values).where(eq(schema.dailyLogs.id, id));
      } else {
        const tell = text(form, "tell", { label: "the note to your team", max: MAX_COMMENT });
        const [log] = await db.insert(schema.dailyLogs).values({ ...values, projectId: project.id, authorId: member.id }).returning({ id: schema.dailyLogs.id });
        if (tell) await postComment(who, { kind: "log", id: log.id }, tell);
      }
      refreshRecord(project.clientLinkToken);
    },
    form.get("shared") === "on" ? "Log saved. Your client can see it" : "Log saved. Only your team can see it",
  );
}

export async function shareLog(id: string, shared: boolean): Promise<ActionResult> {
  return attempt(
    "shareLog",
    async () => {
      const { token } = await owned(id);
      await getDb().update(schema.dailyLogs).set({ shared: Boolean(shared) }).where(eq(schema.dailyLogs.id, id));
      refreshRecord(token);
    },
    shared ? "Your client can see this day" : "Hidden from your client",
  );
}

export async function deleteLog(id: string): Promise<ActionResult> {
  return attempt("deleteLog", async () => {
    const { token } = await owned(id);
    await getDb().delete(schema.dailyLogs).where(eq(schema.dailyLogs.id, id));
    refreshRecord(token);
  });
}
