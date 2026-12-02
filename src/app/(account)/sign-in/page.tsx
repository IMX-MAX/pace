import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="auth-panel">
      <div className="auth-panel__head">
        <h1 className="t-title">Welcome back</h1>
        <p>Sign in to see your jobs, quotes and what&apos;s waiting on clients.</p>
      </div>
      <AuthForm action={signIn} submitLabel="Sign in" pendingLabel="Signing in…">
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required placeholder="you@company.com" /></Field>
        <Field label="Password"><PasswordField autoComplete="current-password" /></Field>
      </AuthForm>
      <div className="auth-panel__alt">New to Pace? <Link href="/sign-up">Create an account</Link></div>
      <p className="auth-panel__note">Clients don&apos;t sign in. They open the private link you send them.</p>
    </div>
  );
}
