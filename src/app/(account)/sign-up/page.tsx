import { IconCheck } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = { title: "Create your account" };

const PERKS = ["Quote, schedule and bill in one place", "Clients approve from a link, no account", "Set up your first job in about 2 minutes"];

export default function SignUpPage() {
  return (
    <div className="auth-panel">
      <div className="auth-panel__head">
        <h1 className="t-title">Create your Pace account</h1>
        <p>For contractors. Your clients never need one.</p>
      </div>
      <ul className="auth-perks">
        {PERKS.map((p) => <li key={p}><IconCheck size={14} aria-hidden />{p}</li>)}
      </ul>
      <AuthForm action={signUp} submitLabel="Create account" pendingLabel="Creating account…">
        <Field label="Your name"><input className="input" name="name" autoComplete="name" required maxLength={80} placeholder="Sam Ortiz" /></Field>
        <Field label="Work email"><input className="input" name="email" type="email" autoComplete="email" required placeholder="you@company.com" /></Field>
        <Field label="Password" hint="At least 8 characters."><PasswordField autoComplete="new-password" /></Field>
      </AuthForm>
      <div className="auth-panel__alt">Already have an account? <Link href="/sign-in">Sign in</Link></div>
    </div>
  );
}
