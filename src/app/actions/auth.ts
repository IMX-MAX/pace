"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth } from "@/lib/auth/server";
import { syncContractor } from "@/server/email";
import { requiredText } from "@/server/form";
import { limit, visitorIp } from "@/server/limit";
import { type ActionResult, attempt, UserError } from "@/server/result";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function credentials(form: FormData) {
  const email = requiredText(form, "email", { label: "your email", max: 254 }).toLowerCase();
  if (!EMAIL.test(email)) throw new UserError("That email doesn't look right.");
  const password = String(form.get("password") ?? "");
  if (password.length < 8) throw new UserError("Passwords need at least 8 characters.");
  return { email, password };
}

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

export async function signOut(): Promise<void> {
  await auth.signOut();
  redirect("/sign-in");
}
