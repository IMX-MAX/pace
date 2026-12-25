import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <>
      <h1>Create your Pace account</h1>
      <AuthForm action={signUp} submitLabel="Create account" pendingLabel="Creating account…" submitClass="action">
        <Field label="Your name">
          <input className="input" name="name" autoComplete="name" required maxLength={80} placeholder="Sam Ortiz" />
        </Field>
        <Field label="Work email">
          <input className="input" name="email" type="email" autoComplete="email" required placeholder="you@company.com" />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <PasswordField autoComplete="new-password" />
        </Field>
      </AuthForm>
      <p className="door__alt">
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </>
  );
}
