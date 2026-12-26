import { InfoTip } from "@/components/ui/info-tip";
import { and, count, eq, ne } from "drizzle-orm";
import type { Metadata } from "next";
import { AccountDanger } from "@/components/settings/account-danger";
import { getDb, schema } from "@/db";
import { IconDownload } from "@/lib/icons";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Account · Settings", robots: { index: false } };

export default async function AccountSettings() {
  const { org, member } = await requireMember();
  const [{ n }] = await getDb().select({ n: count() }).from(schema.members).where(and(eq(schema.members.organizationId, org.id), ne(schema.members.id, member.id)));
  return (
    <>
      <section className="card card--stack">
        <div className="panel__head"><h3>Account</h3></div>
        <div className="panel__body stack" style={{ gap: 4 }}>
          <span className="t-ui">{member.name}</span>
          <span className="t-caption muted">{member.email} · {member.role} at {org.name}</span>
        </div>
      </section>
      <section className="card card--stack">
        <div className="panel__head"><h3>Export your workspace</h3><InfoTip>One ZIP with every job, client, quote, change, cost, receipt, bill and message, as JSON and a spreadsheet-ready CSV per table, plus every photo, receipt image and logo.</InfoTip></div>
        <div className="panel__body stack" style={{ gap: 10 }}>
          <a className="btn btn--outline" href="/api/export" download style={{ alignSelf: "flex-start" }}><IconDownload className="ti" size={14} aria-hidden />Export everything</a>
        </div>
      </section>
      <AccountDanger lastOwner={member.role === "owner"} teamSize={Number(n)} orgName={org.name} />
    </>
  );
}
