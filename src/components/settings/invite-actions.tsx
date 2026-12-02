"use client";

import { useState, useTransition } from "react";
import { acceptInvite, rememberInvite } from "@/app/actions/team";
import { IconAlertCircleFilled } from "@/lib/icons";

export function InviteActions({ token, state, orgName, email }: { token: string; state: "signed-out" | "member" | "ready"; orgName: string | null; email: string | null }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (state === "member")
    return <div className="notice"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>You&apos;re signed in as {email}, which already belongs to {orgName}. Sign out and use the invited email to join.</span></div>;
  if (state === "signed-out")
    return (
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="btn btn--primary" disabled={pending} onClick={() => start(() => rememberInvite(token, "sign-up"))}>Create an account to join</button>
        <button type="button" className="btn btn--outline" disabled={pending} onClick={() => start(() => rememberInvite(token, "sign-in"))}>I have an account</button>
      </div>
    );
  return (
    <div className="stack" style={{ gap: 8 }}>
      <button
        type="button"
        className="btn btn--primary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await acceptInvite(token);
            if (r && !r.ok) setError(r.error);
          })
        }
      >
        {pending ? "Joining…" : `Join as ${email}`}
      </button>
      {error && <p className="field__error" role="alert">{error}</p>}
    </div>
  );
}
