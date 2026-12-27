import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { resetPassword } from "@/app/actions/auth";
import { Field } from "@/components/app/form-dialog";
import { AuthForm } from "@/components/auth/auth-form";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = { title: "Pick a new password", robots: { index: false }, referrer: "no-referrer" };

type Search = Promise<{ token?: string | string[] }>;

async function NewPassword({ searchParams }: { searchParams: Search }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token)
    return (
      <>
        <h1>This link has run out</h1>
        <p className="door__alt">Links work once, for an hour. <Link href="/forgot-password">Get a new one</Link></p>
      </>
    );
  return (
    <>
      <h1>Pick a new password</h1>
      <AuthForm
        action={resetPassword}
        submitLabel="Save password"
        pendingLabel="Saving…"
        submitClass="action"
        done={<p className="door__alt" role="status">Your new password is saved. <Link href="/sign-in">Sign in</Link></p>}
      >
        <input type="hidden" name="token" value={token} />
        <Field label="New password" hint="At least 8 characters.">
          <PasswordField autoComplete="new-password" />
        </Field>
      </AuthForm>
    </>
  );
}

export default function ResetPasswordPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<h1>Pick a new password</h1>}>
      <NewPassword searchParams={searchParams} />
    </Suspense>
  );
}
