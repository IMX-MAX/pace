"use server";

import { getDb, schema } from "@/db";

export type FormState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function joinWithEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  try {
    await getDb()
      .insert(schema.leads)
      .values({ email, source: String(form.get("source") ?? "footer") })
      .onConflictDoNothing({ target: schema.leads.email });
    return { ok: true, message: "You're on the list. We'll email you when your workspace is ready." };
  } catch (error) {
    console.error("joinWithEmail failed", error);
    return { ok: false, message: "Something went wrong on our side. Please try again." };
  }
}

export async function requestDemo(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!name) return { ok: false, message: "Please add your name." };
  if (!EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  try {
    await getDb()
      .insert(schema.demoRequests)
      .values({
        name: name.slice(0, 200),
        email,
        company: String(form.get("company") ?? "").trim().slice(0, 200) || null,
        crewSize: String(form.get("crewSize") ?? "").trim() || null,
        message: String(form.get("message") ?? "").trim().slice(0, 2000) || null,
      });
    return { ok: true, message: "Thanks. We'll email you within one business day to book a time." };
  } catch (error) {
    console.error("requestDemo failed", error);
    return { ok: false, message: "Something went wrong on our side. Please try again." };
  }
}
