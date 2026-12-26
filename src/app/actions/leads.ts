"use server";

import { after } from "next/server";
import { getDb, schema } from "@/db";
import { allow, visitorIp } from "@/server/limit";
import { syncDemoRequest, syncMarketingLead } from "@/server/email";

export type FormState = { ok: boolean; message: string } | null;

const SLOW: FormState = { ok: false, message: "That's a lot of requests at once. Wait a few minutes, then try again." };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function joinWithEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  if (!allow(`lead:${await visitorIp()}`, 5, 10)) return SLOW;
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
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  if (!allow(`demo:${await visitorIp()}`, 5, 60)) return SLOW;
  const cleanName = name.slice(0, 200);
  const company = String(form.get("company") ?? "").trim().slice(0, 200) || null;
  const crewSize = String(form.get("crewSize") ?? "").trim().slice(0, 40) || null;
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
