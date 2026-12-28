"use server";

import { and, count, eq, gt, isNull } from "drizzle-orm";
import { readPrefs } from "@/content/preferences";
import { getDb, schema } from "@/db";
import { notify } from "@/server/notify";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { bumpOrg, refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";
import { tellClientAfter } from "@/server/tell-client";

const clean = (body: string) => {
  const text = String(body ?? "").trim();
  if (!text) throw new UserError("Write a message first.");
  if (text.length > 2000) throw new UserError("Messages can be up to 2,000 characters.");
  return text;
};

export async function sendContractorMessage(projectId: string, body: string): Promise<ActionResult> {
  return attempt("sendContractorMessage", async () => {
    const { project, member } = await projectForAction(projectId);
    const db = getDb();
    const text = clean(body);
    // Several messages in a row send one email, with the first of them.
    const m = schema.messages;
    const [recent] = await db.select({ id: m.id }).from(m).where(and(eq(m.projectId, project.id), eq(m.author, "contractor"), gt(m.createdAt, new Date(Date.now() - 15 * 60_000)))).limit(1);
    await db.insert(m).values({ projectId: project.id, author: "contractor", memberId: member.id, body: text });
    if (!recent) tellClientAfter(project.id, "message", { details: { message: text, senderName: member.name.trim().split(/\s+/)[0] } });
    await db.update(schema.messages).set({ readAt: new Date() }).where(and(eq(schema.messages.projectId, project.id), eq(schema.messages.author, "client"), isNull(schema.messages.readAt)));
    refreshRecord(project.clientLinkToken);
  });
}

export async function sendClientMessage(token: string, body: string): Promise<ActionResult> {
  return attempt("sendClientMessage", async () => {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new UserError("This link isn't valid anymore.");
    const db = getDb();
    const [project] = await db.select().from(schema.projects).where(eq(schema.projects.clientLinkToken, token)).limit(1);
    if (!project) throw new UserError("This link isn't valid anymore.");
    const text = clean(body);
    const [org] = await db.select({ prefs: schema.organizations.prefs }).from(schema.organizations).where(eq(schema.organizations.id, project.organizationId)).limit(1);
    if (!readPrefs(org?.prefs).messages) throw new UserError("Messages are turned off here. Call or email your contractor instead.");
    const m = schema.messages;
    const [{ n }] = await db.select({ n: count() }).from(m).where(and(eq(m.projectId, project.id), eq(m.author, "client"), gt(m.createdAt, new Date(Date.now() - 600_000))));
    if (Number(n) >= 30) throw new UserError("That's a lot of messages at once. Wait a few minutes, then try again.");
    await db.insert(schema.messages).values({ projectId: project.id, author: "client", body: text });
    bumpOrg(project.organizationId);
    await notify(project, "message", `New message on ${project.name}: ${text.slice(0, 80)}`, "messages", (count) => `${count} new messages on ${project.name}`, { email: true, detail: text.slice(0, 600) });
    refreshRecord(token);
  });
}

/** Marks the client's messages on a job as read once the contractor opens the thread. */
export async function markThreadRead(projectId: string): Promise<void> {
  try {
    // Most opens have nothing new to mark, and those shouldn't make every page load again.
    const { project, member } = await projectForAction(projectId, { read: true });
    if (member.role === "viewer") return;
    const marked = await getDb().update(schema.messages).set({ readAt: new Date() }).where(and(eq(schema.messages.projectId, project.id), eq(schema.messages.author, "client"), isNull(schema.messages.readAt))).returning({ id: schema.messages.id });
    if (marked.length) bumpOrg(project.organizationId);
  } catch {
    /* Read receipts are best-effort. */
  }
}
