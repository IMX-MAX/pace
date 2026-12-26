"use client";

import { submitWith } from "@/lib/submit";
import { Select } from "@/components/ui/select";
import { IconCalendar } from "@/lib/icons";
import { useActionState } from "react";
import { type FormState, requestDemo } from "@/app/actions/leads";

export function DemoForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestDemo, null);

  if (state?.ok) {
    return (
      <div className="demo__form demo__done" role="status">
        <IconCalendar className="ti" size={22} aria-hidden />
        <b>Request received</b>
        <p>{state.message}</p>
      </div>
    );
  }

  return (
    <form className="demo__form" action={action} onSubmit={submitWith(action)}>
      <label className="field"><span>Name</span><input className="input" name="name" required autoComplete="name" /></label>
      <label className="field"><span>Work email</span><input className="input" name="email" type="email" required autoComplete="email" /></label>
      <div className="demo__row">
        <label className="field"><span>Company</span><input className="input" name="company" autoComplete="organization" /></label>
        <label className="field">
          <span>Crew size</span>
          <Select name="crewSize" defaultValue="1-3" aria-label="Crew size" options={["1-3", "4-10", "11-25", "26+"].map((v) => ({ value: v, label: v.replace("-", "–") }))} />
        </label>
      </div>
      <label className="field"><span>Anything we should know?</span><textarea className="input" name="message" rows={3} /></label>
      {state && !state.ok ? <p className="demo__error" role="alert">{state.message}</p> : null}
      <button className="action" disabled={pending}>{pending ? "Sending…" : "Request a demo"}</button>
    </form>
  );
}
