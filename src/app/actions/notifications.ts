"use server";

import { and, eq, isNull } from "drizzle-orm";
import { bumpOrg, refreshRecord } from "@/server/revalidate";
import { getDb, schema } from "@/db";
import { onBellOf } from "@/server/queries/messages";
import { type ActionResult, attempt } from "@/server/result";
import { memberForAction } from "@/server/session";

export async function markNotificationsRead(id?: string): Promise<ActionResult> {
  return attempt("markNotificationsRead", async () => {
    const { org, member } = await memberForAction({ read: true });
    const n = schema.notifications;
    await getDb()
      .update(n)
      .set({ readAt: new Date() })
      .where(and(onBellOf(org.id, member.id), isNull(n.readAt), id ? eq(n.id, id) : undefined));
    bumpOrg(org.id);
    refreshRecord();
  });
}

/** Removes one notification, or every one when no id is given. */
export async function dismissNotifications(id?: string): Promise<ActionResult> {
  return attempt("dismissNotifications", async () => {
    const { org, member } = await memberForAction({ read: true });
    const n = schema.notifications;
    await getDb().delete(n).where(and(onBellOf(org.id, member.id), id ? eq(n.id, id) : undefined));
    bumpOrg(org.id);
    refreshRecord();
  });
}
