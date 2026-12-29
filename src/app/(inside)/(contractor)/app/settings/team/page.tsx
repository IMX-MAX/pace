import { and, asc, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import { TeamPanel } from "@/components/settings/team-panel";
import { getDb, schema } from "@/db";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Team · Settings", robots: { index: false } };

export default async function TeamSettings() {
  const { org, member } = await requireMember();
  const db = getDb();
  const [members, invites] = await Promise.all([
    db.select({ id: schema.members.id, name: schema.members.name, email: schema.members.email, role: schema.members.role, hourlyCostCents: schema.members.hourlyCostCents }).from(schema.members).where(eq(schema.members.organizationId, org.id)).orderBy(asc(schema.members.createdAt)),
    db.select({ id: schema.invitations.id, email: schema.invitations.email, role: schema.invitations.role, expiresAt: schema.invitations.expiresAt }).from(schema.invitations).where(and(eq(schema.invitations.organizationId, org.id), isNull(schema.invitations.acceptedAt))).orderBy(asc(schema.invitations.createdAt)),
  ]);
  const boss = member.role === "owner" || member.role === "admin";
  return <TeamPanel me={{ id: member.id, role: member.role }} members={members.map(({ hourlyCostCents, ...m }) => ({ ...m, hourly: boss ? (hourlyCostCents === null ? "" : (hourlyCostCents / 100).toFixed(2).replace(/\.00$/, "")) : null }))} invites={invites.map((i) => ({ ...i, expired: i.expiresAt < new Date() }))} />;
}
