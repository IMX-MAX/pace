"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { type ActionResult, attempt } from "@/server/result";
import { memberForAction } from "@/server/session";

export async function markNotificationsRead(id?: string): Promise<ActionResult> {
  return attempt("markNotificationsRead", async () => {
    const { org } = await memberForAction({ read: true });
    const n = schema.notifications;
    await getDb()
      .update(n)
      .set({ readAt: new Date() })
      .where(and(eq(n.organizationId, org.id), isNull(n.readAt), id ? eq(n.id, id) : undefined));
    revalidatePath("/app", "layout");
  });
}

/** Removes one notification, or every one when no id is given. */
export async function dismissNotifications(id?: string): Promise<ActionResult> {
  return attempt("dismissNotifications", async () => {
    const { org } = await memberForAction({ read: true });
    const n = schema.notifications;
    await getDb().delete(n).where(and(eq(n.organizationId, org.id), id ? eq(n.id, id) : undefined));
    revalidatePath("/app", "layout");
  });
}
