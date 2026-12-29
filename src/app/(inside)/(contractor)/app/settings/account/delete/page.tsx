import { and, count, eq, ne } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccount } from "@/components/settings/delete-account";
import { getDb, schema } from "@/db";
import { IconArrowLeft } from "@/lib/icons";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Delete account · Settings", robots: { index: false } };

export default async function DeleteAccountPage() {
  const { org, member } = await requireMember({ crew: true });
  const db = getDb();
  const total = async (table: typeof schema.projects | typeof schema.clients) => (await db.select({ n: count() }).from(table).where(eq(table.organizationId, org.id)))[0].n;
  const [others, jobs, clients] = await Promise.all([
    db.select({ role: schema.members.role }).from(schema.members).where(and(eq(schema.members.organizationId, org.id), ne(schema.members.id, member.id))),
    total(schema.projects),
    total(schema.clients),
  ]);
  // The same rule deleteAccount enforces: a workspace can't be left without an owner.
  const lastOwner = member.role === "owner" && !others.some((o) => o.role === "owner");
  const outcome = !lastOwner ? "leave" : others.length ? "blocked" : "wipe";

  return (
    <>
      <Link className="btn btn--ghost btn--sm settings-back" href="/app/settings/account">
        <IconArrowLeft className="ti" size={14} aria-hidden />
        Account
      </Link>
      <DeleteAccount outcome={outcome} orgName={org.name} email={member.email} jobs={Number(jobs)} clients={Number(clients)} />
    </>
  );
}
