import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <div className="card auth-card rise">
      <div>
        <h1 className="t-title">Create your Pace account</h1>
        <p className="t-label muted" style={{ margin: "6px 0 0" }}>For contractors. Your clients never need one.</p>
      </div>
      <AuthForm action={signUp} submitLabel="Create account" pendingLabel="Creating account…">
        <Field label="Your name"><input className="input" name="name" autoComplete="name" required maxLength={80} /></Field>
        <Field label="Work email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" hint="At least 8 characters."><input className="input" name="password" type="password" autoComplete="new-password" required minLength={8} /></Field>
      </AuthForm>
      <div className="auth-card__foot">Already have an account? <Link href="/sign-in">Sign in</Link></div>
    </div>
  );
}
