import { InfoTip } from "@/components/ui/info-tip";
import type { Metadata } from "next";
import { Select } from "@/components/ui/select";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createCompany } from "@/app/actions/onboarding";
import { pendingInviteToken } from "@/app/actions/team";
import { TRADES } from "@/content/trades";
import { Field } from "@/components/app/form-dialog";
import { Steps } from "@/components/app/job-wizard/steps";
import { AuthForm } from "@/components/auth/auth-form";
import { getMembership } from "@/server/session";

export const metadata: Metadata = { title: "Set up your company" };

const ONBOARDING_STEPS = ["Account", "Company", "First job"];

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="card auth-card skel" style={{ height: 420 }} />}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  const m = await getMembership();
  const invite = m && !m.member ? await pendingInviteToken() : null;
  if (invite) redirect(`/invite/${invite}`);
  if (!m) redirect("/sign-in");
  if (m.member) redirect("/app");
  const first = m.user.name?.split(" ")[0];
  return (
    <div className="stack" style={{ gap: 16, width: "100%", maxWidth: 460, alignItems: "center" }}>
      <Steps steps={ONBOARDING_STEPS} current={1} />
      <div className="card auth-card auth-card--wide rise">
        <div>
          <h1 className="t-title">
            {first ? `Welcome, ${first}. ` : ""}Tell us about your company <InfoTip>Your company name goes on every quote and client link. You can change these later.</InfoTip>
          </h1>
        </div>
        <AuthForm action={createCompany} submitLabel="Continue" pendingLabel="Setting up…">
          <Field label="Company name"><input className="input" name="company" required maxLength={80} placeholder="Northline Renovations" autoComplete="organization" /></Field>
          <Field label="Your name"><input className="input" name="name" required maxLength={80} defaultValue={m.user.name ?? ""} autoComplete="name" /></Field>
          <Field label="What do you mostly build?">
            <Select name="trade" defaultValue={TRADES[0]} aria-label="Trade" options={TRADES.map((t) => ({ value: t, label: t }))} />
          </Field>
          <div className="field-row">
            <Field label="City"><input className="input" name="city" maxLength={80} placeholder="Toronto" autoComplete="address-level2" /></Field>
            <Field label="Phone" hint="Shown to clients."><input className="input" name="phone" type="tel" maxLength={40} autoComplete="tel" /></Field>
          </div>
          <Field label="Sales tax on quotes" hint="13% is Ontario HST. Each quote can override it.">
            <div className="row" style={{ gap: 6 }}><input className="input num" name="tax" inputMode="decimal" defaultValue="13" style={{ width: 80 }} aria-label="Sales tax percent" /><span className="t-label muted">%</span></div>
          </Field>
        </AuthForm>
      </div>
    </div>
  );
}
