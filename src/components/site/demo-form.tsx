"use client";

import { IconCalendar } from "@tabler/icons-react";
import { useActionState } from "react";
import { type FormState, requestDemo } from "@/app/actions/leads";

export function DemoForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestDemo, null);

  if (state?.ok) {
    return (
      <div className="card demo__form demo__done" role="status">
        <IconCalendar className="ti" size={22} aria-hidden />
        <b>Request received</b>
        <p>{state.message}</p>
      </div>
    );
  }

  return (
    <form className="card demo__form" action={action}>
      <label className="field"><span>Name</span><input className="input" name="name" required autoComplete="name" /></label>
      <label className="field"><span>Work email</span><input className="input" name="email" type="email" required autoComplete="email" /></label>
      <div className="demo__row">
        <label className="field"><span>Company</span><input className="input" name="company" autoComplete="organization" /></label>
        <label className="field">
          <span>Crew size</span>
          <select className="input" name="crewSize" defaultValue="1-3">
            <option value="1-3">1–3</option>
            <option value="4-10">4–10</option>
            <option value="11-25">11–25</option>
            <option value="26+">26+</option>
          </select>
        </label>
      </div>
      <label className="field"><span>Anything we should know?</span><textarea className="input" name="message" rows={3} /></label>
      {state && !state.ok ? <p className="demo__error" role="alert">{state.message}</p> : null}
      <button className="squish squish--block" disabled={pending}>{pending ? "Sending…" : "Request a demo"}</button>
    </form>
  );
}
