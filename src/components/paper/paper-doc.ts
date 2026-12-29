import type { schema } from "@/db";
import { fmtDay, fmtStampDay, fmtStampLong } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { SharedRecord } from "@/server/queries/project";

/** What paper is made from. The client link hands over only these parts of the job and the client. */
export type PaperRecord = Omit<SharedRecord, "project" | "client"> & {
  project: Pick<SharedRecord["project"], "id" | "name" | "address" | "art" | "clientPage">;
  client: Pick<NonNullable<SharedRecord["client"]>, "name" | "email" | "phone"> | null;
};

export type PaperOrg = Pick<typeof schema.organizations.$inferSelect, "id" | "name" | "brandColor" | "logoType" | "updatedAt" | "phone" | "email" | "website" | "taxNumber" | "terms">;
type Line = { text: string; note?: string; amount?: string };
export type PaperDoc = {
  /** Names the PDF when it's saved. */
  file: string;
  heading: string;
  /** Charges tax, so it carries the GST/HST number. */
  taxed: boolean;
  number: string;
  stamp?: string;
  dates: [label: string, value: string][];
  columns: [string, string, string];
  groups: { title?: string; total?: string; lines: Line[] }[];
  sums: { label: string; note?: string; amount: string; big?: boolean }[];
  schedule?: { title: string; lines: Line[] };
  foot: string;
  /** The contractor's own terms. */
  terms?: string;
  /** Where the client signs, or the signature they gave. */
  sign?: { name: string; path: string | null; date: string } | "blank";
};

const money = (v: number) => cents(v, { exact: true });
const percent = (bps: number) => `${(bps / 100).toFixed(2).replace(/\.?0+$/, "")}%`;
const taxLine = (bps: number, tax: number) => (bps > 0 ? [{ label: `Tax (${percent(bps)})`, amount: money(tax) }] : []);

/**
 * One printable document from the job's shared record: "quote", "bill", or the id of an invoice sent along the way.
 * The client gets the same paper, but never a draft. Costs and notes aren't in the shared record, so they can't end up here.
 */
export function paperDoc(r: PaperRecord, org: Pick<PaperOrg, "name" | "terms">, doc: string, { client }: { client: boolean }): PaperDoc | null {
  const job = r.project.name;

  if (doc === "quote") {
    const q = r.quote;
    if (!q || (client && q.status === "draft")) return null;
    const mark = q.status === "approved" ? r.signatures.find((x) => x.quoteId === q.id) : undefined;
    // Once signed, the terms are the ones that were signed, whatever Settings says today.
    const terms = mark?.document.kind === "quote" ? mark.document.terms : org.terms?.trim();
    return {
      file: `Quote ${q.number} - ${job}`,
      heading: "Quote",
      taxed: q.taxRateBps > 0,
      number: q.number,
      stamp: q.status === "draft" ? "Draft" : q.status === "approved" ? "Approved" : undefined,
      dates: [...(q.sentAt ? [["Sent", fmtStampDay(q.sentAt)] as [string, string]] : []), ...(q.approvedAt ? [["Approved", fmtStampDay(q.approvedAt)] as [string, string]] : [])],
      columns: ["Description", "Quantity", q.showUnitPrices ? "Amount" : ""],
      groups: q.sections.map((s) => ({
        title: s.title,
        total: money(s.totalCents),
        lines: s.items.map((i) => ({ text: i.description, note: `${Number(i.quantity).toLocaleString("en-US")} ${i.unit ?? ""}`.trim(), amount: q.showUnitPrices ? money(i.totalCents) : undefined })),
      })),
      sums: [{ label: "Subtotal", amount: money(q.subtotal) }, ...taxLine(q.taxRateBps, q.tax), { label: "Total", amount: money(q.total), big: true }],
      schedule: q.milestones.length ? { title: "Payment schedule", lines: q.milestones.map((m) => ({ text: m.label, amount: money(m.amountCents) })) } : undefined,
      foot: "Any change to this work is priced and sent for approval before it starts.",
      terms: terms || undefined,
      sign: mark ? { name: mark.signerName, path: mark.path, date: fmtStampLong(mark.signedAt) } : q.status === "approved" ? undefined : "blank",
    };
  }

  if (doc === "bill") {
    const b = r.invoice;
    if (!b || (client && b.status === "draft")) return null;
    const sections = new Map(r.quote?.sections.map((s) => [s.id, s.title]));
    const changes = new Map(r.changes.map((c) => [c.id, c]));
    const subtotal = b.lines.reduce((a, l) => a + l.amountCents, 0);
    const tax = Math.round((subtotal * b.taxRateBps) / 10_000);
    const paid = r.payments.reduce((a, p) => a + p.amountCents, 0);
    const due = Math.max(0, subtotal + tax - paid);
    const line = (l: (typeof b.lines)[number]): Line => {
      const co = l.changeOrderId ? changes.get(l.changeOrderId) : undefined;
      return { text: l.description, note: co ? `CO-${co.number}, approved ${fmtStampDay(co.decidedAt)}` : l.quoteSectionId && sections.has(l.quoteSectionId) ? `Quote ${r.quote?.number}` : "", amount: money(l.amountCents) };
    };
    return {
      file: `Final bill ${b.number} - ${job}`,
      heading: "Final bill",
      taxed: b.taxRateBps > 0,
      number: b.number,
      stamp: b.status === "draft" ? "Draft" : due === 0 ? "Paid in full" : undefined,
      dates: b.issuedOn ? [["Issued", fmtDay(b.issuedOn, { year: true })]] : b.sentAt ? [["Sent", fmtStampDay(b.sentAt)]] : [],
      columns: ["Description", "From", "Amount"],
      groups: [{ lines: b.lines.map(line) }],
      sums: [
        { label: "Subtotal", amount: money(subtotal) },
        ...taxLine(b.taxRateBps, tax),
        { label: "Total", amount: money(subtotal + tax) },
        ...r.payments.map((p) => ({ label: p.label, note: `received ${fmtDay(p.receivedOn)}`, amount: `−${money(p.amountCents)}` })),
        { label: "Balance due", amount: money(due), big: true },
      ],
      foot: "Every line comes from the approved quote or an approved change.",
    };
  }

  const i = r.progressInvoices.find((x) => x.id === doc);
  if (!i || (client && i.status === "rolled")) return null;
  const rate = r.quote?.taxRateBps ?? 0;
  const before = Math.round(i.amountCents / (1 + rate / 10_000));
  const settled = i.status === "paid";
  return {
    file: `Invoice ${i.number} - ${job}`,
    heading: "Invoice",
    taxed: rate > 0,
    number: i.number,
    stamp: settled ? "Paid" : i.status === "rolled" ? "Moved to final bill" : undefined,
    dates: [["Sent", fmtStampDay(i.sentAt)], ...(settled ? [["Paid", fmtStampDay(i.paidAt)] as [string, string]] : i.dueOn ? [["Due", fmtDay(i.dueOn, { year: true })] as [string, string]] : [])],
    columns: ["Description", "", "Amount"],
    groups: [{ lines: [{ text: i.label, note: "", amount: money(before) }] }],
    sums: [
      ...(rate ? [{ label: "Subtotal", amount: money(before) }, ...taxLine(rate, i.amountCents - before)] : []),
      { label: "Total", amount: money(i.amountCents), big: !settled },
      ...(settled ? [{ label: "Balance due", amount: money(0), big: true }] : []),
    ],
    foot: `This is one payment toward the total agreed with ${org.name}. The final bill only asks for what's left.`,
  };
}
