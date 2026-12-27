"use server";

import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb } from "@/db";
import { auth } from "@/lib/auth/server";
import { fmtStampLong } from "@/lib/dates";
import { appOrigin, sendAccountEmail, syncContractor } from "@/server/email";
import { requiredText } from "@/server/form";
import { limit, visitorIp } from "@/server/limit";
import { type ActionResult, attempt, UserError } from "@/server/result";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readEmail(form: FormData) {
  const email = requiredText(form, "email", { label: "your email", max: 254 }).toLowerCase();
  if (!EMAIL.test(email)) throw new UserError("That email doesn't look right.");
  return email;
}

function readPassword(form: FormData) {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) throw new UserError("Passwords need at least 8 characters.");
  if (password.length > 128) throw new UserError("Passwords can be up to 128 characters.");
  return password;
}

const credentials = (form: FormData) => ({ email: readEmail(form), password: readPassword(form) });

export async function signUp(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("signUp", async () => {
    const name = requiredText(form, "name", { label: "your name", max: 80 });
    const creds = credentials(form);
    limit(`sign-up:${await visitorIp()}`, 20, 60);
    const { data, error } = await auth.signUp.email({ ...creds, name });
    if (error) throw new UserError(error.message || "We couldn't create that account.");
    after(() => syncContractor({ userId: data?.user?.id, email: creds.email, name, source: "sign_up", eventName: "account_created", contactProperties: { hasWorkspace: false } }));
  });
  if (result.ok) redirect("/onboarding");
  return result;
}

export async function signIn(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("signIn", async () => {
    const creds = credentials(form);
    limit(`sign-in:${await visitorIp()}:${creds.email}`, 10, 10, "Too many tries. Wait a few minutes, then sign in again.");
    const { error } = await auth.signIn.email(creds);
    if (error) throw new UserError(error.status === 401 ? "That email and password don't match." : error.message || "We couldn't sign you in.");
  });
  if (result.ok) redirect("/app");
  return result;
}

/** Emails a link to pick a new password. Says the same thing whether or not there's an account, so nobody can use it to find out who has one. */
export async function requestReset(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt("requestReset", async () => {
    const email = readEmail(form);
    limit(`reset:${await visitorIp()}`, 10, 60);
    limit(`reset:${email}`, 3, 60, "We already sent a few. Check your spam folder, or try again in an hour.");
    const { error } = await auth.requestPasswordReset({ email, redirectTo: `${appOrigin()}/reset-password` });
    if (error) console.error("[requestReset]", error.status, error.message);
  });
}

/** Whose link this is, so they can be told their password changed. Neon's answer doesn't say. */
async function resetOwner(token: string) {
  try {
    const { rows } = await getDb().execute<{ email: string }>(sql`select u.email from neon_auth.verification v join neon_auth."user" u on u.id::text = v.value where v.identifier = ${`reset-password:${token}`} limit 1`);
    return rows[0]?.email ?? null;
  } catch (error) {
    console.error("[resetPassword] owner", error);
    return null;
  }
}

export async function resetPassword(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt("resetPassword", async () => {
    const newPassword = readPassword(form);
    limit(`reset-save:${await visitorIp()}`, 10, 10);
    const token = String(form.get("token") ?? "");
    const email = await resetOwner(token);
    const { error } = await auth.resetPassword({ newPassword, token });
    if (error) throw new UserError(error.status && error.status < 500 ? "That link has run out. Go back and ask for a new one." : "We couldn't save that. Try again in a minute.");
    if (email) after(() => sendAccountEmail("password_changed", email, { changedAt: fmtStampLong(new Date()), resetUrl: `${appOrigin()}/forgot-password` }));
  });
}

export async function signOut(): Promise<void> {
  await auth.signOut();
  redirect("/sign-in");
}
