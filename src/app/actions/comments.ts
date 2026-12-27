"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type CommentTarget, postComment } from "@/server/comments";
import { limit } from "@/server/limit";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction } from "@/server/session";

export async function addComment(target: CommentTarget, body: string): Promise<ActionResult> {
  return attempt("addComment", async () => {
    const who = await memberForAction();
    limit(`comment:${who.member.id}`, 40, 5);
    await postComment(who, target, body);
    refreshRecord();
  });
}

/** Your own, or anyone's if you run the company. */
export async function deleteComment(id: string): Promise<ActionResult> {
  return attempt("deleteComment", async () => {
    const { org, member } = await memberForAction();
    const c = schema.teamComments;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new UserError("That note doesn't exist anymore.");
    const db = getDb();
    const [row] = await db.select({ author: c.authorId }).from(c).innerJoin(schema.projects, eq(schema.projects.id, c.projectId)).where(and(eq(c.id, id), eq(schema.projects.organizationId, org.id))).limit(1);
    if (!row) throw new UserError("That note doesn't exist anymore.");
    if (row.author !== member.id && member.role !== "owner" && member.role !== "admin") throw new UserError("You can only delete your own notes.");
    await db.delete(c).where(eq(c.id, id));
    refreshRecord();
  });
}
