import "server-only";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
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

/** What belongs on one person's bell: everything for the whole office, and anything meant just for them. */
export const onBellOf = (orgId: string, memberId: string) => {
  const n = schema.notifications;
  return and(eq(n.organizationId, orgId), or(isNull(n.memberId), eq(n.memberId, memberId)));
};

export async function loadNotifications(orgId: string, memberId: string) {
  const n = schema.notifications;
  const db = getDb();
  const [items, [{ unread }]] = await Promise.all([
    db.select().from(n).where(onBellOf(orgId, memberId)).orderBy(desc(n.createdAt)).limit(30),
    db.select({ unread: sql<number>`count(*)::int` }).from(n).where(and(onBellOf(orgId, memberId), isNull(n.readAt))),
  ]);
  return { items, unread };
}

export type NotificationItem = Awaited<ReturnType<typeof loadNotifications>>["items"][number];
