"use server";

import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { chat, ocr } from "@/server/ai/mistral";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

type Kind = (typeof schema.costKind.enumValues)[number];
export type ReceiptItem = { description: string; quantity: number; unitCents: number };
export type ReceiptDraft = { id?: string; kind: Kind; vendor: string; purchasedOn: string; items: ReceiptItem[]; taxCents: number; totalCents: number; note: string; hasImage?: boolean; ocr?: string };

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX = 8 * 1024 * 1024;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const int = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);

function readImage(form: FormData) {
  const f = form.get("image");
  if (!(f instanceof File) || f.size === 0) return null;
  if (!IMAGE_TYPES.includes(f.type)) throw new UserError("Receipts can be a JPG, PNG, WebP or PDF.");
  if (f.size > MAX) throw new UserError("Keep receipt photos under 8 MB.");
  return f;
}

/** Reads a receipt photo with Mistral OCR, then has Mistral turn the text into editable fields. Nothing is saved. */
export async function scanReceipt(form: FormData): Promise<ActionResult<ReceiptDraft>> {
  return attempt("scanReceipt", async () => {
    await projectForAction(String(form.get("projectId") ?? ""));
    const f = readImage(form);
    if (!f) throw new UserError("Pick a photo of the receipt.");
    const b64 = Buffer.from(await f.arrayBuffer()).toString("base64");
    const text = await ocr(`data:${f.type};base64,${b64}`, f.type === "application/pdf");
    if (!text) throw new UserError("We couldn't find any text on that photo. Try a sharper one.");
    const msg = await chat(
      [
        {
          role: "system",
          content:
            'You extract renovation-contractor receipts into JSON. Reply with only: {"vendor": string, "date": "YYYY-MM-DD" or "", "kind": one of "materials","labour","subcontractor","permit","other", "items": [{"description": string, "quantity": number, "unit_price": number}], "tax": number, "total": number}. Prices are in dollars as numbers. Combine all taxes into "tax". Skip payment, change and loyalty lines. If unsure about a field, use "" or 0.',
        },
        { role: "user", content: text.slice(0, 20_000) },
      ],
      { json: true },
    );
    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(msg.content ?? "{}");
    } catch {
      throw new UserError("We read the receipt but couldn't sort out the lines. Enter it manually.");
    }
    const cents = (v: unknown) => int(Number(v) * 100);
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .slice(0, 100)
      .map((i: Record<string, unknown>) => ({ description: String(i.description ?? "").slice(0, 160).trim(), quantity: Number(i.quantity) > 0 ? Math.round(Number(i.quantity) * 1000) / 1000 : 1, unitCents: cents(i.unit_price) }))
      .filter((i) => i.description);
    const kind = schema.costKind.enumValues.includes(raw.kind as Kind) ? (raw.kind as Kind) : "materials";
    return {
      kind,
      vendor: String(raw.vendor ?? "").slice(0, 80).trim(),
      purchasedOn: DATE.test(String(raw.date)) ? String(raw.date) : "",
      items,
      taxCents: Math.max(0, cents(raw.tax)),
      totalCents: Math.max(0, cents(raw.total)),
      note: "",
      ocr: text,
    };
  });
}

function validate(d: ReceiptDraft) {
  if (!schema.costKind.enumValues.includes(d.kind)) throw new UserError("Pick a cost type.");
  if (d.purchasedOn && !DATE.test(d.purchasedOn)) throw new UserError("Pick a purchase date.");
  const items = (d.items ?? []).slice(0, 200).map((i, n) => {
    const description = String(i.description ?? "").trim().slice(0, 160);
    const quantity = Number(i.quantity);
    if (!description) throw new UserError(`Item ${n + 1} needs a description.`);
    if (!(quantity > 0) || quantity > 1e6) throw new UserError(`Item ${n + 1} needs a quantity above 0.`);
    return { description, quantity: Math.round(quantity * 1000) / 1000, unitCents: int(i.unitCents) };
  });
  const subtotal = items.reduce((a, i) => a + Math.round(i.quantity * i.unitCents), 0);
  const taxCents = Math.max(0, int(d.taxCents));
  const totalCents = items.length ? subtotal + taxCents : int(d.totalCents);
  if (totalCents <= 0) throw new UserError("Add an item or enter the total.");
  if (totalCents > 1e10) throw new UserError("That total looks too large.");
  return { items, subtotalCents: items.length ? subtotal : totalCents - taxCents, taxCents, totalCents, vendor: String(d.vendor ?? "").trim().slice(0, 80) || null, note: String(d.note ?? "").trim().slice(0, 400) || null };
}

/** Saves a receipt as one record with its items, plus the job-cost line that feeds spend and margin. */
export async function saveReceipt(form: FormData): Promise<ActionResult<{ id: string }>> {
  return attempt(
    "saveReceipt",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      let draft: ReceiptDraft;
      try {
        draft = JSON.parse(String(form.get("receipt") ?? ""));
      } catch {
        throw new UserError("Something went wrong reading the form. Try again.");
      }
      const v = validate(draft);
      const image = readImage(form);
      const img = image ? { imageData: Buffer.from(await image.arrayBuffer()), imageType: image.type } : {};
      const ocrText = typeof draft.ocr === "string" ? { ocr: { text: draft.ocr.slice(0, 50_000) } } : {};
      const db = getDb();
      const purchasedOn = draft.purchasedOn || null;
      const fields = { kind: draft.kind, vendor: v.vendor, purchasedOn, subtotalCents: v.subtotalCents, taxCents: v.taxCents, totalCents: v.totalCents, note: v.note };
      let id = draft.id;
      if (id) {
        const [own] = await db.select({ id: schema.receipts.id }).from(schema.receipts).where(and(eq(schema.receipts.id, id), eq(schema.receipts.projectId, project.id))).limit(1);
        if (!own) throw new UserError("That receipt was deleted.");
        await db.batch([
          db.update(schema.receipts).set({ ...fields, ...img, ...ocrText }).where(eq(schema.receipts.id, id)),
          db.delete(schema.receiptItems).where(eq(schema.receiptItems.receiptId, id)),
          db.update(schema.jobCosts).set({ kind: draft.kind, vendor: v.vendor, amountCents: v.totalCents, incurredOn: purchasedOn, note: v.note }).where(eq(schema.jobCosts.receiptId, id)),
        ]);
      } else {
        const [row] = await db.insert(schema.receipts).values({ projectId: project.id, ...fields, ...img, ...ocrText }).returning({ id: schema.receipts.id });
        id = row.id;
        await db.insert(schema.jobCosts).values({ projectId: project.id, receiptId: id, kind: draft.kind, vendor: v.vendor, amountCents: v.totalCents, incurredOn: purchasedOn ?? new Date().toISOString().slice(0, 10), note: v.note });
      }
      if (v.items.length)
        await db.insert(schema.receiptItems).values(v.items.map((i, n) => ({ receiptId: id!, position: n, description: i.description, quantity: String(i.quantity), unitPriceCents: i.unitCents, totalCents: Math.round(i.quantity * i.unitCents) })));
      refreshRecord();
      return { id: id! };
    },
    "Receipt saved. Only you can see it",
  );
}

export async function getReceipt(id: string): Promise<ActionResult<ReceiptDraft & { projectId: string }>> {
  return attempt("getReceipt", async () => {
    const { org } = await memberForAction({ read: true });
    const db = getDb();
    const [r] = await db
      .select({ r: schema.receipts, orgId: schema.projects.organizationId })
      .from(schema.receipts)
      .innerJoin(schema.projects, eq(schema.projects.id, schema.receipts.projectId))
      .where(eq(schema.receipts.id, id))
      .limit(1);
    if (!r || r.orgId !== org.id) throw new UserError("That receipt was deleted.");
    const items = await db.select().from(schema.receiptItems).where(eq(schema.receiptItems.receiptId, id)).orderBy(asc(schema.receiptItems.position));
    return {
      id,
      projectId: r.r.projectId,
      kind: r.r.kind,
      vendor: r.r.vendor ?? "",
      purchasedOn: r.r.purchasedOn ?? "",
      items: items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unitCents: i.unitPriceCents })),
      taxCents: r.r.taxCents,
      totalCents: r.r.totalCents,
      note: r.r.note ?? "",
      hasImage: !!r.r.imageType,
    };
  });
}
