"use client";

import { IconAlertCircleFilled } from "@tabler/icons-react";
import { useActionState } from "react";
import { createProject } from "@/app/actions/projects";
import { Field } from "./form-dialog";

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProject, null);
  return (
    <form action={action} className="client__grid" style={{ gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)" }}>
      <div className="stack" style={{ gap: 12 }}>
        <section className="card card--stack">
          <div className="panel__head"><h3>The job</h3></div>
          <div className="panel__body stack" style={{ gap: 12 }}>
            <Field label="Job name"><input className="input" name="name" required maxLength={80} placeholder="Kitchen + basement refresh" /></Field>
            <Field label="Address"><input className="input" name="address" maxLength={160} placeholder="41 Linden Ave, Toronto" /></Field>
            <div className="field-row">
              <Field label="Start date"><input className="input" name="startsOn" type="date" /></Field>
              <Field label="Target finish"><input className="input" name="finishesOn" type="date" /></Field>
            </div>
          </div>
        </section>
        <section className="card card--stack">
          <div className="panel__head"><h3>The client</h3><span className="spacer" /><span className="t-caption muted">No account needed</span></div>
          <div className="panel__body stack" style={{ gap: 12 }}>
            <Field label="Name"><input className="input" name="clientName" required maxLength={80} placeholder="Maria Alvarez" /></Field>
            <div className="field-row">
              <Field label="Email"><input className="input" name="clientEmail" type="email" placeholder="maria@example.com" /></Field>
              <Field label="Phone"><input className="input" name="clientPhone" type="tel" maxLength={40} /></Field>
            </div>
          </div>
        </section>
      </div>
      <div className="stack" style={{ gap: 12 }}>
        <div className="card card--stack">
          <div className="panel__head"><h3>What happens next</h3></div>
          <div className="panel__body stack t-label" style={{ gap: 8 }}>
            <span>1. Build the itemized quote.</span>
            <span>2. Send it. The client opens one private link and approves.</span>
            <span>3. Post photos, update the schedule and send changes through the same link.</span>
          </div>
        </div>
        {state && !state.ok && (
          <div className="notice" role="alert">
            <IconAlertCircleFilled className="ti" size={16} aria-hidden />
            <span>{state.error}</span>
          </div>
        )}
        <button type="submit" className="squish squish--block" disabled={pending}>{pending ? "Creating…" : "Create job and start the quote"}</button>
      </div>
    </form>
  );
}
