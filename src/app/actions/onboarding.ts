"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { requiredText } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { getMembership } from "@/server/session";

const slugify = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";

export async function createCompany(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await attempt("createCompany", async () => {
    const m = await getMembership();
    if (!m) throw new UserError("Your session ended. Sign in again to keep going.");
    if (m.member) return;
    const company = requiredText(form, "company", { label: "your company name", max: 80 });
    const name = requiredText(form, "name", { label: "your name", max: 80 });
    const orgId = randomUUID();
    const db = getDb();
    await db.batch([
      db.insert(schema.organizations).values({ id: orgId, name: company, slug: `${slugify(company)}-${orgId.slice(0, 6)}` }),
      db.insert(schema.members).values({ organizationId: orgId, userId: m.user.id, name, email: m.user.email, role: "owner" }),
    ]);
  });
  if (result.ok) redirect("/app");
  return result;
}
