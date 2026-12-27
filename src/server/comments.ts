import "server-only";
import { and, asc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { readMentions } from "@/lib/mentions";
import { fmtDay } from "@/lib/dates";
import { notifyMembers } from "./notify";
import { UserError } from "./result";
import type { Membership } from "./session";

export type CommentTarget = { kind: "log" | "photo" | "todo"; id: string };

export const MAX_COMMENT = 1000;
const s = schema;
const TABLE = { log: s.dailyLogs, photo: s.photos, todo: s.todos } as const;
const COLUMN = { log: "logId", photo: "photoId", todo: "todoId" } as const;
const TAB = { log: "log", photo: "photos", todo: "overview" } as const;

/** Everyone who can open a job. People who only clock in can't, so a tag would lead them nowhere. */
export const loadTaggable = (orgId: string) =>
  getDb().select({ id: s.members.id, name: s.members.name }).from(s.members).where(and(eq(s.members.organizationId, orgId), ne(s.members.role, "crew"))).orderBy(asc(s.members.createdAt));

/** Everything the team has said on one job. Contractor-only. */
export async function loadComments(projectId: string) {
  const c = s.teamComments;
  const rows = await getDb()
    .select({ id: c.id, logId: c.logId, photoId: c.photoId, todoId: c.todoId, body: c.body, createdAt: c.createdAt, authorId: c.authorId, author: s.members.name })
    .from(c)
    .leftJoin(s.members, eq(s.members.id, c.authorId))
    .where(eq(c.projectId, projectId))
    .orderBy(asc(c.createdAt));
  const by = new Map<string, TeamComment[]>();
  for (const { logId, photoId, todoId, ...row } of rows) {
    const on = (logId ?? photoId ?? todoId)!;
    by.set(on, [...(by.get(on) ?? []), row]);
  }
  return by;
}
export type TeamComment = { id: string; body: string; createdAt: Date; authorId: string | null; author: string | null };

/** Saves a note and alerts anyone tagged in it. */
export async function postComment({ org, member }: Membership, target: CommentTarget, raw: string) {
  const body = String(raw ?? "").trim();
  if (!body) throw new UserError("Write something first.");
  if (body.length > MAX_COMMENT) throw new UserError(`Keep it to ${MAX_COMMENT.toLocaleString("en-CA")} characters.`);
  const table = Object.hasOwn(TABLE, target?.kind) ? TABLE[target.kind] : null;
  if (!table || !/^[0-9a-f-]{36}$/i.test(String(target.id))) throw new UserError("That doesn't exist anymore.");
  const db = getDb();
  const [on] = await db
    .select({ projectId: s.projects.id, project: s.projects.name })
    .from(table)
    .innerJoin(s.projects, eq(s.projects.id, table.projectId))
    .where(and(eq(table.id, target.id), eq(s.projects.organizationId, org.id)))
    .limit(1);
  if (!on) throw new UserError("That doesn't exist anymore.");
  await db.insert(s.teamComments).values({ projectId: on.projectId, authorId: member.id, [COLUMN[target.kind]]: target.id, body });
  const tagged = [...new Set(readMentions(body, await loadTaggable(org.id)).flatMap((p) => (p.person && p.person.id !== member.id ? [p.person.id] : [])))];
  if (!tagged.length) return;
  const about =
    target.kind === "log"
      ? await db.select({ day: s.dailyLogs.day }).from(s.dailyLogs).where(eq(s.dailyLogs.id, target.id)).then(([l]) => `the ${fmtDay(l?.day)} log`)
      : target.kind === "todo"
        ? await db.select({ title: s.todos.title }).from(s.todos).where(eq(s.todos.id, target.id)).then(([t]) => `"${t?.title ?? "a to-do"}"`)
        : "a photo";
  await notifyMembers({ id: on.projectId, organizationId: org.id, name: on.project }, tagged, {
    kind: "mention",
    title: `${member.name} tagged you on ${about} · ${on.project}`,
    detail: body.length > 300 ? `${body.slice(0, 299)}…` : body,
    href: `/app/projects/${on.projectId}?tab=${TAB[target.kind]}&note=${target.id}`,
    orgName: org.name,
  });
}
