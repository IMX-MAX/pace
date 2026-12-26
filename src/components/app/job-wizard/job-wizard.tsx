"use client";

import { InfoTip } from "@/components/ui/info-tip";
import { submitWith } from "@/lib/submit";
import { ColorSwatches } from "@/components/ui/color-swatches";
import { DatePicker } from "@/components/ui/date-picker";
import { IconPicker } from "@/components/ui/icon-picker";
import { IconAlertCircleFilled, IconArrowLeft, IconArrowRight, IconBath, IconHomeFilled, IconSofa, IconSquare, IconToolsKitchen2, IconUserPlus } from "@/lib/icons";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { createProject } from "@/app/actions/projects";
import { QUOTE_TEMPLATES, templateById } from "@/content/quote-templates";
import { Field } from "../form-dialog";
import { ClientPreview } from "./preview";
import { Steps } from "./steps";

export type WizardClient = { id: string; name: string; email: string | null; jobs: number };

type JobWizardProps = { orgName: string; clients: WizardClient[]; skipHref?: string; initialClientId?: string };

const ICONS = { kitchen: IconToolsKitchen2, bathroom: IconBath, basement: IconSofa, blank: IconSquare } as const;
const STEPS = ["Client", "Job", "Scope"];
const NEW = "new";

export function JobWizard({ orgName, clients, skipHref, initialClientId }: JobWizardProps) {
  const [state, action, pending] = useActionState(createProject, null);
  const [step, setStep] = useState(0);
  const [clientId, setClientId] = useState(initialClientId ?? (clients.length ? "" : NEW));
  const [v, setV] = useState({ clientName: "", clientEmail: "", clientPhone: "", name: "", address: "", startsOn: "", finishesOn: "", template: "kitchen", icon: "", color: "" });
  const [hint, setHint] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  const picked = clients.find((c) => c.id === clientId);
  const clientName = picked?.name ?? v.clientName;

  /** Checks the fields on the current step with the browser's own validation before moving on. */
  function next() {
    const fields = form.current?.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] input`);
    for (const f of fields ?? []) if (!f.reportValidity()) return;
    if (step === 0 && !clientId) return setHint("Pick a client or add a new one.");
    if (step === 1 && v.startsOn && v.finishesOn && v.finishesOn < v.startsOn) return setHint("The finish date is before the start date.");
    setHint(null);
    setStep((s) => s + 1);
  }

  const error = hint ?? (state && !state.ok ? state.error : null);

  return (
    <form ref={form} action={action} className="client__grid wizard" onSubmit={(e) => (step < 2 ? (e.preventDefault(), next()) : submitWith(action)(e))}>
      <input type="hidden" name="clientId" value={clientId === NEW ? "" : clientId} />
      <input type="hidden" name="template" value={v.template} />
      <div className="stack" style={{ gap: 12 }}>
        <Steps steps={STEPS} current={step} />

        <section className="card card--stack wizard__step" data-step="0" hidden={step !== 0}>
          <div className="panel__head"><h3>Who&apos;s it for?</h3><InfoTip>They never need an account.</InfoTip></div>
          {clients.length > 0 && (
            <div className="pick-list" role="radiogroup" aria-label="Client">
              {clients.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={clientId === c.id} className="pick" onClick={() => setClientId(c.id)}>
                  <span className="avatar">{c.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                  <span className="pick__text"><b className="truncate">{c.name}</b><span className="truncate">{[c.email, `${c.jobs} job${c.jobs === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span></span>
                </button>
              ))}
              <button type="button" role="radio" aria-checked={clientId === NEW} className="pick" onClick={() => setClientId(NEW)}>
                <span className="avatar avatar--ghost"><IconUserPlus className="ti" size={14} aria-hidden /></span>
                <span className="pick__text"><b>New client</b><span>Add their details</span></span>
              </button>
            </div>
          )}
          {clientId === NEW && (
            <div className="panel__body stack" style={{ gap: 12 }}>
              <Field label="Name"><input className="input" name="clientName" value={v.clientName} onChange={set("clientName")} required maxLength={80} placeholder="Maria Alvarez" autoComplete="off" /></Field>
              <div className="field-row">
                <Field label="Email" hint="For sending their link."><input className="input" name="clientEmail" type="email" value={v.clientEmail} onChange={set("clientEmail")} placeholder="maria@example.com" autoComplete="off" /></Field>
                <Field label="Phone"><input className="input" name="clientPhone" type="tel" value={v.clientPhone} onChange={set("clientPhone")} maxLength={40} autoComplete="off" /></Field>
              </div>
            </div>
          )}
        </section>

        <section className="card card--stack wizard__step" data-step="1" hidden={step !== 1}>
          <div className="panel__head"><h3>The job</h3></div>
          <div className="panel__body stack" style={{ gap: 12 }}>
            <Field label="Job name" hint="Clients see this at the top of their link."><input className="input" name="name" value={v.name} onChange={set("name")} required maxLength={80} placeholder="Kitchen + basement refresh" /></Field>
            <Field label="Icon and color" hint="Shows next to the job in your sidebar.">
              <div className="row" style={{ gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <span className="project__icon" style={{ width: 40, height: 40, borderRadius: 11 }} data-color={v.color || undefined}>
                  <IconPicker name="icon" value={v.icon} onChange={(k) => setV((x) => ({ ...x, icon: k }))} label="Job icon" />
                </span>
                <ColorSwatches name="color" value={v.color} onChange={(k) => setV((x) => ({ ...x, color: k }))} label="Job color" />
              </div>
            </Field>
            <Field label="Address"><input className="input" name="address" value={v.address} onChange={set("address")} maxLength={160} placeholder="41 Linden Ave, Toronto" /></Field>
            <div className="field-row">
              <Field label="Start date"><DatePicker name="startsOn" value={v.startsOn} onChange={(d) => setV((x) => ({ ...x, startsOn: d }))} aria-label="Start date" /></Field>
              <Field label="Target finish" hint="Approved changes move this."><DatePicker name="finishesOn" value={v.finishesOn} min={v.startsOn || undefined} onChange={(d) => setV((x) => ({ ...x, finishesOn: d }))} aria-label="Target finish" /></Field>
            </div>
          </div>
        </section>

        <section className="card card--stack wizard__step" data-step="2" hidden={step !== 2}>
          <div className="panel__head"><h3>Start the quote from</h3><span className="spacer" /><span className="t-caption muted">You set every price</span></div>
          <div className="tpl-grid" role="radiogroup" aria-label="Starting scope">
            {QUOTE_TEMPLATES.map((t) => {
              const Icon = ICONS[t.id as keyof typeof ICONS] ?? IconHomeFilled;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={v.template === t.id} className="tpl" onClick={() => setV((x) => ({ ...x, template: t.id }))}>
                  <Icon className="ti" size={18} aria-hidden />
                  <b>{t.label}</b>
                  <span>{t.hint}</span>
                </button>
              );
            })}
          </div>
        </section>

        {error && <div className="notice" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{error}</span></div>}

        <div className="row" style={{ gap: 8 }}>
          {step > 0 ? (
            <button type="button" className="btn btn--outline" onClick={() => { setHint(null); setStep((s) => s - 1); }}><IconArrowLeft className="ti" size={16} aria-hidden />Back</button>
          ) : (
            skipHref && <Link className="btn btn--ghost" href={skipHref}>Skip for now</Link>
          )}
          <span className="spacer" />
          {step < 2 ? (
            <button key="next" type="button" className="squish" onClick={next}>Continue<IconArrowRight className="ti" size={16} aria-hidden /></button>
          ) : (
            <button key="submit" type="submit" className="squish" disabled={pending}>{pending ? "Creating…" : "Create job and build the quote"}</button>
          )}
        </div>
      </div>

      <div className="stack wizard__aside" style={{ gap: 8 }}>
        <div className="insp-label">What {clientName.trim().split(/\s+/)[0] || "your client"} will see</div>
        <ClientPreview orgName={orgName} clientName={clientName} name={v.name} address={v.address} startsOn={v.startsOn} finishesOn={v.finishesOn} template={templateById(v.template)} />
      </div>
    </form>
  );
}
