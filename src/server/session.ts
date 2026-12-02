import "server-only";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getDb, schema } from "@/db";
import { auth } from "@/lib/auth/server";
import { UserError } from "./result";

export const getUser = cache(async () => {
  await connection();
  const { data } = await auth.getSession();
  return data?.user ?? null;
});

export const getMembership = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const [row] = await getDb()
    .select({ member: schema.members, org: schema.organizations })
    .from(schema.members)
    .innerJoin(schema.organizations, eq(schema.organizations.id, schema.members.organizationId))
    .where(eq(schema.members.userId, user.id))
    .limit(1);
  return { user, member: row?.member ?? null, org: row?.org ?? null };
});

export type Membership = {
  user: NonNullable<Awaited<ReturnType<typeof getUser>>>;
  member: typeof schema.members.$inferSelect;
  org: typeof schema.organizations.$inferSelect;
};

/** For pages: sends signed-out people to sign in and new accounts to set up their company. */
export async function requireMember(): Promise<Membership> {
  const m = await getMembership();
  if (!m) redirect("/sign-in");
  if (!m.member || !m.org) redirect("/onboarding");
  return m as Membership;
}

/** For actions: same checks, but as an error the form can show. */
export async function memberForAction({ read = false }: { read?: boolean } = {}): Promise<Membership> {
  const m = await getMembership();
  if (!m) throw new UserError("Your session ended. Sign in again to keep going.");
  if (!m.member || !m.org) throw new UserError("Set up your company first.");
  if (!read && m.member.role === "viewer") throw new UserError("Viewers can look but not change anything. Ask an admin for edit access.");
  return m as Membership;
}

/** Company settings, branding and team: owners and admins only. */
export async function adminForAction(): Promise<Membership> {
  const m = await memberForAction();
  if (m.member.role !== "owner" && m.member.role !== "admin") throw new UserError("Only owners and admins can change workspace settings.");
  return m;
}

/** Loads a project only if it belongs to the signed-in contractor's company. */
export async function projectForAction(projectId: string | null, opts: { read?: boolean } = {}) {
  const m = await memberForAction(opts);
  if (!projectId) throw new UserError("That job doesn't exist anymore.");
  const [project] = await getDb()
    .select()
    .from(schema.projects)
    .where(and(eq(schema.projects.id, projectId), eq(schema.projects.organizationId, m.org.id)))
    .limit(1);
  if (!project) throw new UserError("That job doesn't exist or belongs to another company.");
  return { ...m, project };
}
