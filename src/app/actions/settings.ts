"use server";

import { and, eq, inArray } from "drizzle-orm";
import { BRAND_CHOICES, HEX_COLOR, readBrand } from "@/content/branding";
import { PREFS } from "@/content/preferences";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import { syncContractor } from "@/server/email";
import { requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { adminForAction } from "@/server/session";

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

function refresh() {
  revalidatePath("/app", "layout");
  revalidatePath("/p", "layout");
}

export async function saveCompany(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveCompany", async () => {
    const { org } = await adminForAction();
    const rate = Number(String(form.get("taxRate") ?? "").trim() || "0");
    if (!Number.isFinite(rate) || rate < 0 || rate > 30) throw new UserError("Tax rate needs to be between 0 and 30%.");
    const email = text(form, "email", { label: "an email", max: 120 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new UserError("That email doesn't look right.");
    const name = requiredText(form, "name", { label: "a company name", max: 80 });
    const trade = text(form, "trade", { label: "a trade", max: 60 });
    const city = text(form, "city", { label: "a city", max: 80 });
    const db = getDb();
    await db.update(schema.organizations).set({
      name,
      trade,
      city,
      phone: text(form, "phone", { label: "a phone number", max: 40 }),
      email,
      website: text(form, "website", { label: "a website", max: 120 }),
      taxRateBps: Math.round(rate * 100),
    }).where(eq(schema.organizations.id, org.id));
    after(async () => {
      try {
        const members = await db
          .select({ userId: schema.members.userId, email: schema.members.email, name: schema.members.name, role: schema.members.role })
          .from(schema.members)
          .where(eq(schema.members.organizationId, org.id));
        await Promise.allSettled(
          members.map((m) =>
            syncContractor({
              userId: m.userId,
              email: m.email,
              name: m.name,
              orgId: org.id,
              company: name,
              trade: trade ?? undefined,
              city: city ?? undefined,
              role: m.role,
            }),
          ),
        );
      } catch (err) {
        console.error("[loops] saveCompany sync failed", err);
      }
    });
    refresh();
  }, "Company details saved");
}

async function readLogo(form: FormData, field: string) {
  const logo = form.get(field);
  if (!(logo instanceof File) || logo.size === 0) return null;
  if (!LOGO_TYPES.includes(logo.type)) throw new UserError("Logos can be PNG, JPG, WebP or SVG.");
  if (logo.size > 512 * 1024) throw new UserError("Keep each logo under 512 KB.");
  const buf = Buffer.from(await logo.arrayBuffer());
  if (logo.type === "image/svg+xml" && /<script|on\w+=|javascript:/i.test(buf.toString("utf8"))) throw new UserError("That SVG has scripts in it. Export it again without them.");
  return { buf, type: logo.type };
}

export async function saveBranding(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveBranding", async () => {
    const { org } = await adminForAction();
    const color = String(form.get("brandColor") ?? "").trim();
    if (color && !HEX_COLOR.test(color)) throw new UserError("Pick a brand color.");
    const style = readBrand(Object.fromEntries([...Object.keys(BRAND_CHOICES), "brandHeaderColor"].map((k) => [k, String(form.get(k) ?? "")])));
    style.brandTagline = text(form, "brandTagline", { label: "a tagline", max: 80 }) ?? "";
    const patch: Partial<typeof schema.organizations.$inferInsert> = { brandColor: color || null, prefs: { ...org.prefs, ...style }, updatedAt: new Date() };
    const light = await readLogo(form, "logo");
    const dark = await readLogo(form, "logoDark");
    if (light) (patch.logoData = light.buf), (patch.logoType = light.type);
    if (dark) (patch.logoDarkData = dark.buf), (patch.logoDarkType = dark.type);
    if (form.get("removeLogo") === "on") (patch.logoData = null), (patch.logoType = null);
    if (form.get("removeLogoDark") === "on") (patch.logoDarkData = null), (patch.logoDarkType = null);
    await getDb().update(schema.organizations).set(patch).where(eq(schema.organizations.id, org.id));
    refresh();
  }, "Branding saved");
}

export async function saveClientLink(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveClientLink", async () => {
    const { org } = await adminForAction();
    const flag = (k: string) => form.get(k) === "on";
    await getDb()
      .update(schema.organizations)
      .set({
        portalWelcome: text(form, "portalWelcome", { label: "a welcome message", max: 400 }),
        portalShowPhotos: flag("portalShowPhotos"),
        portalShowTimeline: flag("portalShowTimeline"),
        portalShowHistory: flag("portalShowHistory"),
        portalShowContact: flag("portalShowContact"),
      })
      .where(eq(schema.organizations.id, org.id));
    refresh();
  }, "Client link saved");
}

/** Feature switches and tax. Turning tax off zeroes it on quotes that aren't approved yet; approved quotes and bills keep theirs. */
export async function savePreferences(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("savePreferences", async () => {
    const { org } = await adminForAction();
    const prefs = { ...org.prefs, ...Object.fromEntries(PREFS.map((p) => [p.key, form.get(p.key) === "on"])) };
    const taxEnabled = form.get("taxEnabled") === "on";
    const db = getDb();
    await db.update(schema.organizations).set({ prefs, taxEnabled }).where(eq(schema.organizations.id, org.id));
    if (!taxEnabled && org.taxEnabled) {
      const open = db.select({ id: schema.projects.id }).from(schema.projects).where(eq(schema.projects.organizationId, org.id));
      await db.update(schema.quotes).set({ taxRateBps: 0 }).where(and(inArray(schema.quotes.projectId, open), inArray(schema.quotes.status, ["draft", "sent", "viewed"])));
    }
    refresh();
  }, "Preferences saved");
}
