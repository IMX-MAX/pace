"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { memberForAction } from "@/server/session";

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const HEX = /^#[0-9a-f]{6}$/i;

function refresh() {
  revalidatePath("/app", "layout");
  revalidatePath("/p", "layout");
}

export async function saveCompany(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveCompany", async () => {
    const { org } = await memberForAction();
    const rate = Number(String(form.get("taxRate") ?? "").trim() || "0");
    if (!Number.isFinite(rate) || rate < 0 || rate > 30) throw new UserError("Tax rate needs to be between 0 and 30%.");
    const email = text(form, "email", { label: "an email", max: 120 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new UserError("That email doesn't look right.");
    await getDb().update(schema.organizations).set({
      name: requiredText(form, "name", { label: "a company name", max: 80 }),
      trade: text(form, "trade", { label: "a trade", max: 60 }),
      city: text(form, "city", { label: "a city", max: 80 }),
      phone: text(form, "phone", { label: "a phone number", max: 40 }),
      email,
      website: text(form, "website", { label: "a website", max: 120 }),
      taxRateBps: Math.round(rate * 100),
    }).where(eq(schema.organizations.id, org.id));
    refresh();
  }, "Company details saved");
}

export async function saveBranding(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveBranding", async () => {
    const { org } = await memberForAction();
    const color = String(form.get("brandColor") ?? "").trim();
    if (color && !HEX.test(color)) throw new UserError("Pick a brand color.");
    const flag = (k: string) => form.get(k) === "on";
    const patch: Partial<typeof schema.organizations.$inferInsert> = {
      brandColor: color || null,
      portalWelcome: text(form, "portalWelcome", { label: "a welcome message", max: 400 }),
      portalShowPhotos: flag("portalShowPhotos"),
      portalShowTimeline: flag("portalShowTimeline"),
      portalShowHistory: flag("portalShowHistory"),
      portalShowContact: flag("portalShowContact"),
    };
    const logo = form.get("logo");
    if (logo instanceof File && logo.size > 0) {
      if (!LOGO_TYPES.includes(logo.type)) throw new UserError("Logos can be PNG, JPG, WebP or SVG.");
      if (logo.size > 512 * 1024) throw new UserError("Keep the logo under 512 KB.");
      const buf = Buffer.from(await logo.arrayBuffer());
      if (logo.type === "image/svg+xml" && /<script|on\w+=|javascript:/i.test(buf.toString("utf8"))) throw new UserError("That SVG has scripts in it. Export it again without them.");
      patch.logoData = buf;
      patch.logoType = logo.type;
    }
    if (form.get("removeLogo") === "on") {
      patch.logoData = null;
      patch.logoType = null;
    }
    await getDb().update(schema.organizations).set(patch).where(eq(schema.organizations.id, org.id));
    refresh();
  }, "Branding saved");
}
