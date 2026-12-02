import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="card auth-card rise">
      <div>
        <h1 className="t-title">Sign in to Pace</h1>
        <p className="t-label muted" style={{ margin: "6px 0 0" }}>Clients don&apos;t sign in. They use the link you send them.</p>
      </div>
      <AuthForm action={signIn} submitLabel="Sign in" pendingLabel="Signing in…">
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password"><input className="input" name="password" type="password" autoComplete="current-password" required minLength={8} /></Field>
      </AuthForm>
      <div className="auth-card__foot">New to Pace? <Link href="/sign-up">Create an account</Link></div>
    </div>
  );
}
