import { lineTotal } from "@/lib/money";

type Item = { quantity: string | number; unitPriceCents: number };
type Change = { amountCents: number; scheduleDays: number; status: string };
type Phase = { status: string };

export const PAYMENT_SPLIT = [
  { label: "Deposit on approval", share: 0.25 },
  { label: "Rough-in complete", share: 0.35 },
  { label: "Final walkthrough", share: 0.4 },
] as const;

export const sumItems = (items: Item[]) => items.reduce((a, i) => a + lineTotal(i.quantity, i.unitPriceCents), 0);

export const taxOn = (subtotal: number, rateBps: number) => Math.round((subtotal * rateBps) / 10_000);

/** Splits a total so the parts always add back up to it exactly. */
export function splitPayments(total: number) {
  let given = 0;
  return PAYMENT_SPLIT.map((p, i) => {
    const amount = i === PAYMENT_SPLIT.length - 1 ? total - given : Math.round(total * p.share);
    given += amount;
    return { label: p.label, share: p.share, amountCents: amount };
  });
}

/** Agreed total = approved quote + every approved change. Pending changes are shown, never counted. */
export function agreedTotals<C extends Change>(quoteSubtotal: number, changes: C[]) {
  const approved = changes.filter((c) => c.status === "approved");
  const pending = changes.filter((c) => c.status === "pending");
  const extras = approved.reduce((a, c) => a + c.amountCents, 0);
  return {
    base: quoteSubtotal,
    approved,
    pending,
    extras,
    agreed: quoteSubtotal + extras,
    pendingAmount: pending.reduce((a, c) => a + c.amountCents, 0),
    days: approved.reduce((a, c) => a + c.scheduleDays, 0),
  };
}

/** Done phases count fully and the one in progress counts half. */
export function progressOf(phases: Phase[]): number {
  if (!phases.length) return 0;
  const score = phases.reduce((a, p) => a + (p.status === "done" ? 1 : p.status === "active" ? 0.5 : 0), 0);
  return Math.round((score / phases.length) * 100);
}

/** What has been billed and paid so far against the agreed total, tax included. */
export function billingOf(agreed: number, taxRateBps: number, invoices: { amountCents: number; status: string }[], payments: { amountCents: number }[]) {
  const total = agreed + taxOn(agreed, taxRateBps);
  const open = invoices.filter((i) => i.status === "sent").reduce((a, i) => a + i.amountCents, 0);
  const paid = payments.reduce((a, p) => a + p.amountCents, 0);
  // Money already in, plus money asked for, is spoken for. Only the rest can go on a new invoice.
  return { total, open, paid, left: Math.max(0, total - paid - open) };
}
