import "server-only";
import { and, eq, getTableColumns } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { getDb, schema } from "@/db";
import { auth } from "@/lib/auth/server";
import { UserError } from "./result";
import { bumpOrg, orgTag } from "./revalidate";

export const getUser = cache(async () => {
  await connection();
  const { data } = await auth.getSession();
  return data?.user ?? null;
});

/** The company without its logo files, which only /api/logo needs. They can be megabytes, and this runs on every page. */
const { logoData: _light, logoDarkData: _dark, ...ORG } = getTableColumns(schema.organizations);
export type Org = Omit<typeof schema.organizations.$inferSelect, "logoData" | "logoDarkData">;

async function placeOf(userId: string) {
  const [row] = await getDb()
    .select({ member: schema.members, org: ORG })
    .from(schema.members)
    .innerJoin(schema.organizations, eq(schema.organizations.id, schema.members.organizationId))
    .where(eq(schema.members.userId, userId))
    .limit(1);
  return row ?? null;
}

/** Straight from the database, for anything that changes something. */
export const getMembership = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const row = await placeOf(user.id);
  return { user, member: row?.member ?? null, org: row?.org ?? null };
});

async function keptPlace(userId: string) {
  "use cache: remote";
  const row = await placeOf(userId);
  if (row) {
    cacheTag(orgTag(row.org.id));
    cacheLife({ stale: 300, revalidate: 86_400, expire: 7 * 86_400 });
  } else cacheLife("seconds");
  return row;
}

/**
 * The same, for looking at things: kept until something in the company is saved, so opening a page doesn't wake the database.
 * Changing a role or removing someone is a save, so it takes effect on their next click.
 */
export const viewingAs = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  // Someone without a company may have just made or joined one, so that answer is always checked.
  const row = (await keptPlace(user.id)) ?? (await placeOf(user.id));
  return { user, member: row?.member ?? null, org: row?.org ?? null };
});

export type Membership = {
  user: NonNullable<Awaited<ReturnType<typeof getUser>>>;
  member: typeof schema.members.$inferSelect;
  org: Org;
};

/** Crew only clock in and out, so every page and action is closed to them unless it says `crew: true`. */
export const isCrew = (m: { member: { role: string } | null } | null) => m?.member?.role === "crew";

/** For routes that hand out a file or a live feed: the signed-in person's company, or null. Crew get null too. */
export async function officeOrg() {
  const m = await viewingAs();
  return m?.org && !isCrew(m) ? m.org : null;
}

/** For pages: sends signed-out people to sign in, new accounts to set up their company and crew to their hours. */
export async function requireMember({ crew = false }: { crew?: boolean } = {}): Promise<Membership> {
  const m = await viewingAs();
  if (!m) redirect("/sign-in");
  if (!m.member || !m.org) redirect("/onboarding");
  if (!crew && isCrew(m)) redirect("/app/hours");
  return m as Membership;
}

/** For actions: same checks, but as an error the form can show. */
export async function memberForAction({ read = false, crew = false }: { read?: boolean; crew?: boolean } = {}): Promise<Membership> {
  const m = await getMembership();
  if (!m) throw new UserError("Your session ended. Sign in again to keep going.");
  if (!m.member || !m.org) throw new UserError("Set up your company first.");
  if (!crew && isCrew(m)) throw new UserError("Your account is for clocking in and out. Ask an admin for more access.");
  if (!read && m.member.role === "viewer") throw new UserError("Viewers can look but not change anything. Ask an admin for edit access.");
  // Whoever asks for more than reading is about to change something.
  if (!read) bumpOrg(m.org.id);
  return m as Membership;
}

/** Company settings, branding and team: owners and admins only. */
export async function adminForAction(): Promise<Membership> {
  const m = await memberForAction();
  if (m.member.role !== "owner" && m.member.role !== "admin") throw new UserError("Only owners and admins can change workspace settings.");
  return m;
}

/** Loads a project only if it belongs to the signed-in contractor's company. */
export async function projectForAction(projectId: string | null, opts: { read?: boolean; crew?: boolean } = {}) {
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
