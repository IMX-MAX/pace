"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { TRADES } from "@/content/trades";
import { getDb, schema } from "@/db";
import { syncContractor } from "@/server/email";
import { oneOf, requiredText, text } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { getMembership, memberForAction } from "@/server/session";

const slugify = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";

function taxBps(form: FormData) {
  const raw = String(form.get("tax") ?? "").replace("%", "").trim();
  const pct = raw === "" ? 13 : Number(raw);
  if (!Number.isFinite(pct) || pct < 0 || pct > 30) throw new UserError("Sales tax needs to be between 0% and 30%.");
  return Math.round(pct * 100);
}

/** Step 2 of onboarding: the company every client link and quote is branded with. */
export async function createCompany(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("createCompany", async () => {
    const m = await getMembership();
    if (!m) throw new UserError("Your session ended. Sign in again to keep going.");
    if (m.member) return;
    const company = requiredText(form, "company", { label: "your company name", max: 80 });
    const name = requiredText(form, "name", { label: "your name", max: 80 });
    const trade = oneOf(form, "trade", TRADES, "your trade");
    const city = text(form, "city", { label: "your city", max: 80 });
    const orgId = randomUUID();
    const db = getDb();
    await db.batch([
      db.insert(schema.organizations).values({
        id: orgId,
        name: company,
        slug: `${slugify(company)}-${orgId.slice(0, 6)}`,
        trade,
        city,
        phone: text(form, "phone", { label: "your phone", max: 40 }),
        taxRateBps: taxBps(form),
      }),
      db.insert(schema.members).values({ organizationId: orgId, userId: m.user.id, name, email: m.user.email, role: "owner" }),
    ]);
    after(() =>
      syncContractor({
        userId: m.user.id,
        email: m.user.email.toLowerCase(),
        name,
        orgId,
        company,
        trade,
        city: city ?? undefined,
        role: "owner",
        eventName: "workspace_created",
        eventProperties: { company, trade },
        contactProperties: { hasWorkspace: true },
      }),
    );
  });
  if (result.ok) redirect("/onboarding/job");
  return result;
}

export async function dismissSetup(): Promise<ActionResult> {
  return attempt("dismissSetup", async () => {
    const { org } = await memberForAction();
    await getDb().update(schema.organizations).set({ setupDismissedAt: new Date() }).where(eq(schema.organizations.id, org.id));
    refreshRecord();
  });
}
