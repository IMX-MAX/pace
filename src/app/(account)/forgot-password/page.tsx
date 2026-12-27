import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1>Forgot your password?</h1>
      <AuthForm
        action={requestReset}
        submitLabel="Email me a link"
        pendingLabel="Sending…"
        submitClass="action"
        done={<p className="door__alt" role="status">Check your email. If you have an account, there&apos;s a link to pick a new password. It works for an hour.</p>}
      >
        <Field label="Email">
          <input className="input" name="email" type="email" autoComplete="email" required placeholder="you@company.com" />
        </Field>
      </AuthForm>
      <p className="door__alt">
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </>
  );
}
