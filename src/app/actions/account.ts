"use server";

import { and, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import { auth } from "@/lib/auth/server";
import { removeContractor, sendAccountEmail } from "@/server/email";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { runningEntry, stopEntry } from "@/server/time";
import { bumpOrg } from "@/server/revalidate";
import { memberForAction } from "@/server/session";

/**
 * Deletes the signed-in account. If they're the last owner, the whole workspace goes with it
 * (every job, client, photo and bill); otherwise only their membership is removed.
 */
export async function deleteAccount(confirm: string): Promise<ActionResult> {
  const result = await attempt("deleteAccount", async () => {
    const { org, member } = await memberForAction({ read: true, crew: true });
    if (confirm.trim().toLowerCase() !== "delete") throw new UserError("Type delete to confirm.");
    bumpOrg(org.id);
    const db = getDb();
    const others = await db.select({ id: schema.members.id, role: schema.members.role }).from(schema.members).where(and(eq(schema.members.organizationId, org.id), ne(schema.members.id, member.id)));
    const lastOwner = member.role === "owner" && !others.some((o) => o.role === "owner");
    if (lastOwner && others.length) throw new UserError("Make someone else an owner first, or remove the rest of the team to delete the whole workspace.");
    if (lastOwner) await db.delete(schema.organizations).where(eq(schema.organizations.id, org.id));
    else {
      const running = await runningEntry(member.id);
      if (running) await stopEntry(running, new Date());
      await db.delete(schema.members).where(eq(schema.members.id, member.id));
    }
    try {
      await (auth as unknown as { deleteUser: (b: object) => Promise<unknown> }).deleteUser({});
    } catch (err) {
      console.error("[deleteAccount] auth user", err);
    }
    await auth.signOut().catch(() => {});
    after(async () => {
      await sendAccountEmail("account_deleted", member.email, {}, `deleted:${member.userId}`);
      await removeContractor({ userId: member.userId, email: member.email });
    });
  });
  if (result.ok) redirect("/?deleted=1");
  return result;
}
