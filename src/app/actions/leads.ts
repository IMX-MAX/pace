"use server";

import { after } from "next/server";
import { getDb, schema } from "@/db";
import { syncDemoRequest, syncMarketingLead } from "@/server/email";

export type FormState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function joinWithEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  const source = String(form.get("source") ?? "footer").trim().slice(0, 60) || "footer";
  try {
    await getDb()
      .insert(schema.leads)
      .values({ email, source })
      .onConflictDoNothing({ target: schema.leads.email });
    after(() => syncMarketingLead({ email, source }));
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
  const cleanName = name.slice(0, 200);
  const company = String(form.get("company") ?? "").trim().slice(0, 200) || null;
  const crewSize = String(form.get("crewSize") ?? "").trim() || null;
  const message = String(form.get("message") ?? "").trim().slice(0, 2000) || null;
  try {
    await getDb()
      .insert(schema.demoRequests)
      .values({
        name: cleanName,
        email,
        company,
        crewSize,
        message,
      });
    after(() => syncDemoRequest({ name: cleanName, email, company, crewSize, message }));
    return { ok: true, message: "Thanks. We'll email you within one business day to book a time." };
  } catch (error) {
    console.error("requestDemo failed", error);
    return { ok: false, message: "Something went wrong on our side. Please try again." };
  }
}
