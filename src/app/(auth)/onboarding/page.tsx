import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createCompany } from "@/app/actions/onboarding";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { getMembership } from "@/server/session";

export const metadata: Metadata = { title: "Set up your company" };

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="card auth-card skel" style={{ height: 320 }} />}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  const m = await getMembership();
  if (!m) redirect("/sign-in");
  if (m.member) redirect("/app");
  return (
    <div className="card auth-card rise">
      <div>
        <h1 className="t-title">Set up your company</h1>
        <p className="t-label muted" style={{ margin: "6px 0 0" }}>Clients see this name on every link you send.</p>
      </div>
      <AuthForm action={createCompany} submitLabel="Open my dashboard" pendingLabel="Setting up…">
        <Field label="Company name"><input className="input" name="company" required maxLength={80} placeholder="Northline Renovations" /></Field>
        <Field label="Your name"><input className="input" name="name" required maxLength={80} defaultValue={m.user.name ?? ""} /></Field>
      </AuthForm>
    </div>
  );
}
