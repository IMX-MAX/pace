import "server-only";
import { createHash } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isSignaturePath, type SignatureInput, type SignedDocument } from "@/lib/signature";
import type { QuoteRecord } from "./queries/project";
import { UserError } from "./result";

export function quoteDocument(q: QuoteRecord, terms: string | null): SignedDocument {
  return {
    kind: "quote",
    number: q.number,
    sections: q.sections.map((s) => ({ title: s.title, totalCents: s.totalCents, items: s.items.map((i) => ({ description: i.description, quantity: String(i.quantity), unit: i.unit, unitPriceCents: i.unitPriceCents })) })),
    subtotalCents: q.subtotal,
    taxRateBps: q.taxRateBps,
    taxCents: q.tax,
    totalCents: q.total,
    payments: q.milestones.map((m) => ({ label: m.label, amountCents: m.amountCents })),
    terms: terms?.trim() || null,
  };
}

type Change = { number: number; title: string; description: string | null; amountCents: number; scheduleDays: number };
export const changeDocument = (c: Change, agreed: number): SignedDocument => ({
  kind: "change",
  number: c.number,
  title: c.title,
  description: c.description,
  amountCents: c.amountCents,
  scheduleDays: c.scheduleDays,
  agreedBeforeCents: agreed,
  agreedAfterCents: agreed + c.amountCents,
});

/** Sorts keys first: Postgres returns jsonb with its own key order, and a stored copy has to give the same answer. */
const canonical = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(canonical) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, canonical(x)])) : v;
export const fingerprint = (doc: SignedDocument) => createHash("sha256").update(JSON.stringify(canonical(doc))).digest("hex");

/** Checks what the browser sent. The name is required even with a drawn line: a line alone doesn't say whose it is. */
export function readSignature(raw: SignatureInput | null | undefined) {
  const name = typeof raw?.name === "string" ? raw.name.replace(/\s+/g, " ").trim() : "";
  if (name.length < 2) throw new UserError("Add your full name.");
  if (name.length > 100) throw new UserError("That name is too long.");
  if (raw!.path !== null && !isSignaturePath(raw!.path)) throw new UserError("Sign in the box first, or type your name instead.");
  return { signerName: name, path: raw!.path };
}

const g = schema.signatures;

/** Signatures that still stand on a job, newest first, without the full document. */
export const loadSignatures = (projectId: string) =>
  getDb()
    .select({ id: g.id, quoteId: g.quoteId, changeOrderId: g.changeOrderId, signerName: g.signerName, path: g.path, signedAt: g.signedAt, document: g.document })
    .from(g)
    .where(and(eq(g.projectId, projectId), isNull(g.voidedAt)))
    .orderBy(desc(g.signedAt));
export type Signature = Awaited<ReturnType<typeof loadSignatures>>[number];
