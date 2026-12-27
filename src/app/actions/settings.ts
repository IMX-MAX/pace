"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { BRAND_CHOICES, HEX_COLOR, readBrand } from "@/content/branding";
import { PREFS } from "@/content/preferences";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import { syncContractor } from "@/server/email";
import { requiredText, text } from "@/server/form";
import { lineTotal } from "@/lib/money";
import { readTaxNumber } from "@/lib/tax-number";
import { splitPayments, taxOn } from "@/server/totals";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { adminForAction } from "@/server/session";

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

function refresh() {
  refreshRecord();
  revalidatePath("/p", "layout");
}

export async function saveCompany(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("saveCompany", async () => {
    const { org } = await adminForAction();
    // With tax turned off the form has no tax fields, and what was saved before stays.
    const rate = form.has("taxRate") ? Number(String(form.get("taxRate")).trim() || "0") : org.taxRateBps / 100;
    const typed = text(form, "taxNumber", { label: "a GST/HST number", max: 30 });
    const taxNumber = form.has("taxNumber") ? typed && readTaxNumber(typed) : org.taxNumber;
    if (typed && !taxNumber) throw new UserError("A GST/HST number is 9 digits, then RT and 4 digits, like 123456789 RT0001.");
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
      taxNumber,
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
        terms: text(form, "terms", { label: "your terms", max: 6000 }),
        portalShowPhotos: flag("portalShowPhotos"),
        portalShowTimeline: flag("portalShowTimeline"),
        portalShowHistory: flag("portalShowHistory"),
        portalShowContact: flag("portalShowContact"),
      })
      .where(eq(schema.organizations.id, org.id));
    refresh();
  }, "Client link saved");
}

/**
 * Feature switches and tax. Turning tax off takes it off every quote that isn't approved, along with the payments split from that price.
 * Turning it on adds it to drafts only, so a price a client has already been sent never goes up by itself. Approved quotes and bills keep theirs.
 */
export async function savePreferences(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt("savePreferences", async () => {
    const { org } = await adminForAction();
    const prefs = { ...org.prefs, ...Object.fromEntries(PREFS.map((p) => [p.key, form.get(p.key) === "on"])) };
    const taxEnabled = form.get("taxEnabled") === "on";
    const db = getDb();
    const { organizations, projects, quotes, quoteSections, quoteLineItems, paymentMilestones } = schema;
    const save = db.update(organizations).set({ prefs, taxEnabled }).where(eq(organizations.id, org.id));
    if (taxEnabled === org.taxEnabled) await save;
    else {
      const rate = taxEnabled ? org.taxRateBps : 0;
      const open = await db
        .select({ id: quotes.id })
        .from(quotes)
        .innerJoin(projects, eq(projects.id, quotes.projectId))
        .where(and(eq(projects.organizationId, org.id), taxEnabled ? eq(quotes.status, "draft") : ne(quotes.status, "approved")));
      const ids = open.map((q) => q.id);
      const [items, scheduled] = ids.length
        ? await Promise.all([
            db.select({ quoteId: quoteSections.quoteId, quantity: quoteLineItems.quantity, unitPriceCents: quoteLineItems.unitPriceCents }).from(quoteLineItems).innerJoin(quoteSections, eq(quoteSections.id, quoteLineItems.sectionId)).where(inArray(quoteSections.quoteId, ids)),
            db.selectDistinct({ quoteId: paymentMilestones.quoteId }).from(paymentMilestones).where(inArray(paymentMilestones.quoteId, ids)),
          ])
        : [[], []];
      const payments = scheduled.flatMap(({ quoteId }) => {
        const subtotal = items.filter((i) => i.quoteId === quoteId).reduce((a, i) => a + lineTotal(i.quantity, i.unitPriceCents), 0);
        return splitPayments(subtotal + taxOn(subtotal, rate)).map((m, position) => ({ quoteId, position, label: m.label, amountCents: m.amountCents }));
      });
      await db.batch([
        save,
        ...(ids.length ? [db.update(quotes).set({ taxRateBps: rate }).where(and(inArray(quotes.id, ids), ne(quotes.status, "approved")))] : []),
        ...(payments.length ? [db.delete(paymentMilestones).where(inArray(paymentMilestones.quoteId, scheduled.map((x) => x.quoteId))), db.insert(paymentMilestones).values(payments)] : []),
      ]);
    }
    refresh();
  }, "Preferences saved");
}
