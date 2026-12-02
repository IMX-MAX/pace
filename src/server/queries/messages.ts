import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

const m = schema.messages;

/** The shared thread for one job. Safe for the client link: messages hold nothing private. */
export async function loadThread(projectId: string) {
  const latest = await getDb()
    .select({ id: m.id, author: m.author, body: m.body, createdAt: m.createdAt, readAt: m.readAt, memberName: schema.members.name })
    .from(m)
    .leftJoin(schema.members, eq(schema.members.id, m.memberId))
    .where(eq(m.projectId, projectId))
    .orderBy(desc(m.createdAt))
    .limit(300);
  return latest.reverse();
}

export type ThreadMessage = Awaited<ReturnType<typeof loadThread>>[number];

export async function loadNotifications(orgId: string) {
  const n = schema.notifications;
  const db = getDb();
  const [items, [{ unread }]] = await Promise.all([
    db.select().from(n).where(eq(n.organizationId, orgId)).orderBy(desc(n.createdAt)).limit(30),
    db.select({ unread: sql<number>`count(*)::int` }).from(n).where(and(eq(n.organizationId, orgId), isNull(n.readAt))),
  ]);
  return { items, unread };
}

export type NotificationItem = Awaited<ReturnType<typeof loadNotifications>>["items"][number];
