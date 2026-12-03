"use client";

import { useState, useTransition } from "react";
import { deleteAccount } from "@/app/actions/account";
import { IconTrash } from "@/lib/icons";

export function AccountDanger({ lastOwner, teamSize, orgName }: { lastOwner: boolean; teamSize: number; orgName: string }) {
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const wipes = lastOwner && teamSize === 0;
  return (
    <section className="card card--stack danger-card">
      <div className="panel__head"><h3>Delete account</h3></div>
      <div className="panel__body stack" style={{ gap: 10 }}>
        <p className="t-label muted" style={{ margin: 0 }}>
          {wipes
            ? `You're the only one in ${orgName}, so this deletes the whole workspace: every job, client, photo, bill and message. Client links stop working. Export first if you might need any of it.`
            : `This removes you from ${orgName}. The workspace and its jobs stay for the rest of the team.`}
        </p>
        <label className="field">
          <span className="field__label">Type delete to confirm</span>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" placeholder="delete" />
        </label>
        {error && <p className="field__error" role="alert">{error}</p>}
        <button
          type="button"
          className="btn btn--destructive"
          style={{ alignSelf: "flex-start" }}
          disabled={typed.trim().toLowerCase() !== "delete" || pending}
          onClick={() =>
            start(async () => {
              const r = await deleteAccount(typed);
              if (r && !r.ok) setError(r.error);
            })
          }
        >
          <IconTrash className="ti" size={14} aria-hidden />
          {pending ? "Deleting…" : wipes ? "Delete account and workspace" : "Delete my account"}
        </button>
      </div>
    </section>
  );
}
