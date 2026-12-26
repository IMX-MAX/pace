"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

export type NewTodo = { title: string; punch: boolean; assigneeId: string | null; dueOn: string | null };

export async function addTodo(projectId: string, todo: NewTodo): Promise<ActionResult> {
  return attempt("addTodo", async () => {
    const { project, org } = await projectForAction(projectId);
    const title = String(todo.title ?? "").trim();
    if (!title) throw new UserError("Write what needs doing.");
    if (title.length > 160) throw new UserError("Keep it to 160 characters.");
    if (todo.dueOn && !/^\d{4}-\d{2}-\d{2}$/.test(todo.dueOn)) throw new UserError("That due date isn't valid.");
    const db = getDb();
    if (todo.assigneeId) {
      const [who] = await db.select({ id: schema.members.id }).from(schema.members).where(and(eq(schema.members.id, todo.assigneeId), eq(schema.members.organizationId, org.id))).limit(1);
      if (!who) throw new UserError("That person isn't on your team anymore.");
    }
    await db.insert(schema.todos).values({ projectId: project.id, title, punch: Boolean(todo.punch), assigneeId: todo.assigneeId || null, dueOn: todo.dueOn || null });
    refreshRecord();
  });
}

async function owned(id: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ id: schema.todos.id })
    .from(schema.todos)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.todos.projectId))
    .where(and(eq(schema.todos.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That item doesn't exist anymore.");
}

export async function checkTodo(id: string, done: boolean): Promise<ActionResult> {
  return attempt("checkTodo", async () => {
    await owned(id);
    await getDb().update(schema.todos).set({ doneAt: done ? new Date() : null }).where(eq(schema.todos.id, id));
    refreshRecord();
  });
}

export async function deleteTodo(id: string): Promise<ActionResult> {
  return attempt("deleteTodo", async () => {
    await owned(id);
    await getDb().delete(schema.todos).where(eq(schema.todos.id, id));
    refreshRecord();
  });
}
