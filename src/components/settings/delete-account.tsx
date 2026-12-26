"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteAccount } from "@/app/actions/account";
import { Steps } from "@/components/app/job-wizard/steps";
import { IconAlertCircleFilled, IconArrowRight, IconDownload, IconTrash } from "@/lib/icons";

type Props = {
  /** wipe: the whole workspace goes. leave: only this person does. blocked: they must hand over ownership first. */
  outcome: "wipe" | "leave" | "blocked";
  orgName: string;
  email: string;
  jobs: number;
  clients: number;
};

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Deleting an account, one decision at a time: what goes, a copy to keep, then the confirmation. */
export function DeleteAccount({ outcome, orgName, email, jobs, clients }: Props) {
  const wipes = outcome === "wipe";
  const steps = wipes ? ["What's deleted", "Keep a copy", "Confirm"] : ["What happens", "Confirm"];
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // The next step's heading takes focus, so a keyboard or screen reader lands where the page went.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);
  const go = (n: number) => {
    moved.current = true;
    setError(null);
    setStep(n);
  };

  if (outcome === "blocked")
    return (
      <section className="card card--stack danger-card">
        <div className="panel__head"><h3>Choose a new owner first</h3></div>
        <div className="panel__body stack" style={{ gap: 16 }}>
          <p className="danger-card__say">You&apos;re the only owner of {orgName}, and other people work there. Make someone else an owner and come back, or remove the rest of the team to delete the whole workspace.</p>
          <div className="danger-card__acts">
            <Link className="btn btn--primary" href="/app/settings/team">Open team settings</Link>
          </div>
        </div>
      </section>
    );

  const at = steps[step];
  const ready = typed.trim().toLowerCase() === "delete";
  const title = at === "Keep a copy" ? "Keep a copy first" : at === "Confirm" ? "Confirm it's you" : wipes ? `Delete ${orgName}` : `Leave ${orgName}`;

  return (
    <>
      <Steps steps={steps} current={step} />
      <section className="card card--stack danger-card" key={step}>
        <div className="panel__head"><h3 ref={heading} tabIndex={-1}>{title}</h3></div>
        <form
          className="panel__body stack"
          style={{ gap: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (at !== "Confirm") return go(step + 1);
            if (!ready || pending) return;
            start(async () => {
              const r = await deleteAccount(typed);
              if (r && !r.ok) setError(r.error);
            });
          }}
        >
          {step === 0 && (
            <>
              <p className="danger-card__say">{wipes ? "You're the only person here, so the whole workspace is deleted with your account. This can't be undone." : "Your account is deleted and you lose access. This can't be undone."}</p>
              <ul className="danger-card__list">
                {wipes ? (
                  <>
                    <li>{many(jobs, "job")} and {many(clients, "client")}, with every quote, change, photo, bill and message</li>
                    <li>Every client link stops working</li>
                    <li>Your sign-in, {email}</li>
                  </>
                ) : (
                  <>
                    <li>Your sign-in, {email}</li>
                    <li>The jobs stay with the rest of the team</li>
                  </>
                )}
              </ul>
            </>
          )}
          {at === "Keep a copy" && (
            <>
              <p className="danger-card__say">Download everything in one ZIP: your records as JSON and spreadsheets, plus photos, receipts and logos. You can&apos;t get it back later.</p>
              <div>
                <a className="btn btn--outline" href="/api/export" download><IconDownload className="ti" size={14} aria-hidden />Export everything</a>
              </div>
            </>
          )}
          {at === "Confirm" && (
            <label className="field">
              <span className="field__label">Type delete to confirm</span>
              <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" placeholder="delete" />
            </label>
          )}
          {error && <p className="notice notice--bad" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden />{error}</p>}
          <div className="danger-card__acts">
            {step > 0 ? (
              <button type="button" className="btn btn--outline" onClick={() => go(step - 1)} disabled={pending}>Back</button>
            ) : (
              <Link className="btn btn--outline" href="/app/settings/account">Keep my account</Link>
            )}
            {at === "Confirm" ? (
              <button key="delete" type="submit" className="btn btn--destructive" disabled={!ready || pending} aria-busy={pending}>
                <IconTrash className="ti" size={14} aria-hidden />
                {pending ? "Deleting…" : wipes ? "Delete account and workspace" : "Delete my account"}
              </button>
            ) : (
              <button key="next" type="submit" className="btn btn--primary">Continue<IconArrowRight className="ti" size={14} aria-hidden /></button>
            )}
          </div>
        </form>
      </section>
    </>
  );
}
