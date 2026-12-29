import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb, schema } from "@/db";
import { getMembership } from "@/server/session";
import { InviteActions } from "@/components/settings/invite-actions";

export const metadata: Metadata = { title: "Join a workspace", robots: { index: false } };

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="card auth-card skel" style={{ height: 280 }} />}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = /^[A-Za-z0-9_-]{20,64}$/.test(token);
  const [row] = valid
    ? await getDb()
        .select({ invite: schema.invitations, org: { name: schema.organizations.name } })
        .from(schema.invitations)
        .innerJoin(schema.organizations, eq(schema.organizations.id, schema.invitations.organizationId))
        .where(eq(schema.invitations.token, token))
        .limit(1)
    : [];
  const m = await getMembership();
  const dead = !row || row.invite.acceptedAt || row.invite.expiresAt < new Date();

  return (
    <div className="card auth-card rise stack" style={{ gap: 14, maxWidth: 440, margin: "0 auto" }}>
      {dead ? (
        <>
          <h1 className="t-title" style={{ margin: 0 }}>This invitation can&apos;t be used</h1>
          <p className="muted">It was already accepted, cancelled or has expired. Ask whoever invited you to send a new one.</p>
          <Link className="btn btn--outline" href="/sign-in">Go to sign in</Link>
        </>
      ) : (
        <>
          <span className="t-caption muted">Invitation</span>
          <h1 className="t-title" style={{ margin: 0 }}>Join {row.org.name} on Pace</h1>
          <p className="muted">You&apos;ll share the same jobs, quotes, schedule and client messages as the rest of the team, as {row.invite.role === "owner" || row.invite.role === "admin" ? `an ${row.invite.role}` : `a ${row.invite.role}`}. The invite is for {row.invite.email}.</p>
          <InviteActions token={token} state={!m ? "signed-out" : m.member ? "member" : "ready"} orgName={m?.org?.name ?? null} email={m?.user.email ?? null} />
        </>
      )}
    </div>
  );
}
