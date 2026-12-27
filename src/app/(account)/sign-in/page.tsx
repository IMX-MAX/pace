import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <h1>Sign in to Pace</h1>
      <AuthForm action={signIn} submitLabel="Sign in" pendingLabel="Signing in…" submitClass="action">
        <Field label="Email">
          <input className="input" name="email" type="email" autoComplete="email" required placeholder="you@company.com" />
        </Field>
        <Field label="Password">
          <PasswordField autoComplete="current-password" />
        </Field>
      </AuthForm>
      <p className="door__alt">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="door__alt">
        New to Pace? <Link href="/sign-up">Create an account</Link>
      </p>
      <p className="door__alt">Here as a client? Open the link your contractor sent you. You don&apos;t need an account.</p>
    </>
  );
}
