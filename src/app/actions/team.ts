"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import { appOrigin, roleLabel, sendAccountEmail, sendTeamInvite, syncContractor } from "@/server/email";
import { limit } from "@/server/limit";
import { runningEntry, stopEntry } from "@/server/time";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { bumpOrg, refreshRecord } from "@/server/revalidate";
import { adminForAction, getMembership } from "@/server/session";

export type Role = (typeof schema.memberRole.enumValues)[number];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INVITE_COOKIE = "pace-invite";
const DAYS = 14;

const owner = adminForAction;

export type InviteResult = ActionResult & { link?: string; emailed?: boolean };

/** Invites a contractor by email. Re-inviting the same address refreshes the link. */
export async function inviteMember(email: string, role: Role): Promise<InviteResult> {
  let link = "";
  let emailed = false;
  const result = await attempt("inviteMember", async () => {
    const m = await adminForAction();
    if (!schema.memberRole.enumValues.includes(role)) throw new UserError("Pick a role.");
    if (role === "owner" && m.member.role !== "owner") throw new UserError("Only an owner can invite another owner.");
    const to = email.trim().toLowerCase();
    if (!EMAIL.test(to)) throw new UserError("That email doesn't look right.");
    const db = getDb();
    const [already] = await db.select({ id: schema.members.id }).from(schema.members).where(and(eq(schema.members.organizationId, m.org.id), eq(schema.members.email, to))).limit(1);
    if (already) throw new UserError("They're already on your team.");
    limit(`invite:${m.org.id}`, 30, 60);
    const token = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + DAYS * 864e5);
    await db
      .insert(schema.invitations)
      .values({ organizationId: m.org.id, email: to, role, token, invitedBy: m.member.id, expiresAt })
      .onConflictDoUpdate({ target: [schema.invitations.organizationId, schema.invitations.email], set: { role, token, expiresAt, acceptedAt: null, invitedBy: m.member.id } });
    link = `${appOrigin()}/invite/${token}`;
    emailed = await sendTeamInvite({ to, inviterName: m.member.name, inviterEmail: m.member.email, orgName: m.org.name, role, inviteUrl: link });
    refreshRecord();
  }, "Invitation ready");
  return result.ok ? { ...result, message: emailed ? "Invitation emailed" : "Invitation link copied. Send it to them.", link, emailed } : result;
}

export async function revokeInvite(id: string): Promise<ActionResult> {
  return attempt("revokeInvite", async () => {
    const { org } = await owner();
    await getDb().delete(schema.invitations).where(and(eq(schema.invitations.id, id), eq(schema.invitations.organizationId, org.id)));
    refreshRecord();
  }, "Invitation cancelled");
}

async function ownersLeft(orgId: string, except: string) {
  const rows = await getDb().select({ id: schema.members.id }).from(schema.members).where(and(eq(schema.members.organizationId, orgId), eq(schema.members.role, "owner"), ne(schema.members.id, except)));
  return rows.length;
}

export async function setMemberRole(memberId: string, role: Role): Promise<ActionResult> {
  return attempt("setMemberRole", async () => {
    const { org, member } = await owner();
    if (!schema.memberRole.enumValues.includes(role)) throw new UserError("Pick a role.");
    const db = getDb();
    const [target] = await db.select().from(schema.members).where(and(eq(schema.members.id, memberId), eq(schema.members.organizationId, org.id))).limit(1);
    if (!target) throw new UserError("They're not on the team anymore.");
    if (member.role !== "owner" && (target.role === "owner" || role === "owner")) throw new UserError("Only an owner can change who's an owner.");
    if (target.role === "owner" && role !== "owner" && !(await ownersLeft(org.id, target.id))) throw new UserError("A workspace needs at least one owner. Make someone else an owner first.");
    await db.update(schema.members).set({ role }).where(eq(schema.members.id, target.id));
    after(() =>
      syncContractor({
        userId: target.userId,
        email: target.email,
        name: target.name,
        orgId: org.id,
        company: org.name,
        trade: org.trade ?? undefined,
        city: org.city ?? undefined,
        role,
      }),
    );
    refreshRecord();
  }, "Role updated");
}

export async function removeMember(memberId: string): Promise<ActionResult> {
  return attempt("removeMember", async () => {
    const { org, member } = await owner();
    if (memberId === member.id) throw new UserError("To leave, delete your account under Account.");
    const db = getDb();
    const [target] = await db.select().from(schema.members).where(and(eq(schema.members.id, memberId), eq(schema.members.organizationId, org.id))).limit(1);
    if (!target) throw new UserError("They're not on the team anymore.");
    if (target.role === "owner" && member.role !== "owner") throw new UserError("Only an owner can remove another owner.");
    // Their hours stay on the jobs, so a clock left running is stopped first.
    const running = await runningEntry(target.id);
    if (running) await stopEntry(running, new Date());
    await db.delete(schema.members).where(eq(schema.members.id, target.id));
    refreshRecord();
  }, "Removed from the team");
}

/** Remembers an invite across sign-up so onboarding can send the new account back to accept it. */
export async function rememberInvite(token: string, to: "sign-up" | "sign-in") {
  if (/^[A-Za-z0-9_-]{20,64}$/.test(token)) (await cookies()).set(INVITE_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: DAYS * 86400, path: "/" });
  redirect(to === "sign-in" ? "/sign-in" : "/sign-up");
}

export async function pendingInviteToken(): Promise<string | null> {
  return (await cookies()).get(INVITE_COOKIE)?.value ?? null;
}

export async function acceptInvite(token: string): Promise<ActionResult> {
  const result = await attempt("acceptInvite", async () => {
    const m = await getMembership();
    if (!m) throw new UserError("Sign in first.");
    if (m.member) throw new UserError(`You're already in ${m.org?.name ?? "a workspace"}. Delete that account's workspace or use another email to join.`);
    const db = getDb();
    const [inv] = await db.select().from(schema.invitations).where(eq(schema.invitations.token, token)).limit(1);
    if (!inv || inv.acceptedAt) throw new UserError("That invitation was already used or cancelled.");
    if (inv.expiresAt < new Date()) throw new UserError("That invitation expired. Ask for a new one.");
    const [org] = await db
      .select({ name: schema.organizations.name, trade: schema.organizations.trade, city: schema.organizations.city })
      .from(schema.organizations)
      .where(eq(schema.organizations.id, inv.organizationId))
      .limit(1);
    const memberName = m.user.name || m.user.email.split("@")[0];
    // Taken first, so one link opened by two people at once lets only one of them in.
    const mine = eq(schema.invitations.id, inv.id);
    const [taken] = await db.update(schema.invitations).set({ acceptedAt: new Date() }).where(and(mine, eq(schema.invitations.token, token), isNull(schema.invitations.acceptedAt))).returning({ id: schema.invitations.id });
    if (!taken) throw new UserError("That invitation was already used or cancelled.");
    try {
      await db.insert(schema.members).values({ organizationId: inv.organizationId, userId: m.user.id, name: memberName, email: m.user.email.toLowerCase(), role: inv.role });
    } catch (error) {
      await db.update(schema.invitations).set({ acceptedAt: null }).where(mine);
      throw error;
    }
    bumpOrg(inv.organizationId);
    (await cookies()).delete(INVITE_COOKIE);
    after(() =>
      syncContractor({
        userId: m.user.id,
        email: m.user.email.toLowerCase(),
        name: memberName,
        orgId: inv.organizationId,
        company: org?.name,
        trade: org?.trade ?? undefined,
        city: org?.city ?? undefined,
        role: inv.role,
        source: "team_invite",
        eventName: "team_joined",
        eventProperties: { company: org?.name ?? "", role: inv.role },
        contactProperties: { hasWorkspace: true },
      }),
    );
    after(async () => {
      try {
        if (!inv.invitedBy) return;
        const team = await db.select({ id: schema.members.id, email: schema.members.email }).from(schema.members).where(eq(schema.members.organizationId, inv.organizationId));
        const inviter = team.find((t) => t.id === inv.invitedBy);
        if (inviter) await sendAccountEmail("team_joined", inviter.email, { memberName, orgName: org?.name ?? "your team", roleLabel: roleLabel(inv.role), seats: String(team.length) }, `joined:${inv.id}`);
      } catch (error) {
        console.error("[email] team_joined", error);
      }
    });
  });
  if (result.ok) redirect("/app");
  return result;
}
