import type { ThreadItem } from "@/components/shared/thread";
import { job, outletChange, pastChanges, quoteSections, quoteTotal } from "@/content/sample-job";
import type { ChangeOrder } from "@/server/queries/org";
import type { BudgetRow, InvoiceRow, LogItem } from "@/components/app/job/money";
import { agreedTotals, splitPayments, sumItems, taxOn } from "@/server/totals";

/* The sample job in the same shape the database returns, so the app's own components can draw it. */
export type Decision = "pending" | "approved" | "declined";

export const company = { name: "Northline Renovations", contractor: "Sam Ortiz", first: "Sam", initials: "NR" };
export const client = { name: job.client, first: "Maria", last: "Alvarez" };
export const project = { name: job.name, address: job.address, startsOn: "2026-10-06", finishesOn: "2026-12-18", headline: "the cabinets are in." };
export const approvedAt = new Date("2026-10-05T22:40:00Z");
export const HST = 1300;

export const base = quoteTotal * 100;

export function changesFor(decision: Decision): ChangeOrder[] {
  const row = (c: { number: number; title: string; detail?: string; amount: number; sent: string; decided: string }, status: ChangeOrder["status"]): ChangeOrder => ({
    id: `co-${c.number}`,
    projectId: "sample",
    number: c.number,
    title: c.title,
    icon: null,
    description: c.detail ?? null,
    amountCents: c.amount * 100,
    scheduleDays: 0,
    status,
    sentAt: new Date(c.sent),
    decidedAt: status === "pending" ? null : new Date(c.decided),
    createdAt: new Date(c.sent),
  });
  return [...pastChanges.map((c) => row(c, "approved")), row(outletChange, decision)];
}

export const totalsFor = (changes: ChangeOrder[]) => agreedTotals(base, changes);

export const sections = quoteSections.map((s) => {
  const items = s.items.map((i) => ({ ...i, quantity: String(i.qty), unitPriceCents: i.price * 100 }));
  return { name: s.name, items, total: sumItems(items) };
});
export const quoteTax = taxOn(base, HST);

/* The payment schedule from the approved quote: the deposit is in, rough-in is paid, the rest is still to bill. */
export const invoiceRows: InvoiceRow[] = splitPayments(base + quoteTax).map((m, i) => ({
  id: m.label,
  label: m.label,
  number: ["INV-1001", "INV-1002"][i] ?? null,
  amountCents: m.amountCents,
  state: i < 2 ? "paid" : "ready",
  note: ["paid Oct 7", "paid Oct 27"][i] ?? "from the approved quote",
}));

const BUDGETS: Record<string, [number, number]> = {
  "Demolition and haul-away": [1900, 540],
  "Electrical and plumbing": [4300, 2180],
  "Cabinets and counters": [14200, 13250],
  "Tile and backsplash": [2100, 1146],
  Flooring: [2600, 0],
  "Paint and trim": [1500, 0],
};
export const budgetRows: BudgetRow[] = sections.map((s) => ({ id: s.name, title: s.name, price: s.total, budget: (BUDGETS[s.name]?.[0] ?? 0) * 100, spent: (BUDGETS[s.name]?.[1] ?? 0) * 100 }));

export const logs: LogItem[] = [
  { id: "l1", day: "2026-11-26", crew: 3, weather: "Snow", work: "Hung the last two uppers and levelled the window wall. Pantry door is back on.", delays: null, shared: true },
  { id: "l2", day: "2026-11-25", crew: 2, weather: "Cloudy", work: "Set the lowers and scribed the end panel to the wall.", delays: "Hardware order is short four handles. New ones land Friday.", shared: false },
  { id: "l3", day: "2026-11-18", crew: 3, weather: "Clear", work: "Uppers level and fixed. Vented the hood through the roof.", delays: null, shared: true },
];
export const files = [
  { name: "Signed contract.pdf", meta: "Contract · 412 KB · Oct 5", shared: true },
  { name: "Kitchen layout rev C.pdf", meta: "Drawing · 1.8 MB · Oct 9", shared: true },
  { name: "Electrical permit.pdf", meta: "Permit · 240 KB · Oct 12", shared: false },
];

export const phases = [
  { name: "Demolition", from: "2026-10-06", to: "2026-10-09", status: "done" },
  { name: "Rough-in", from: "2026-10-13", to: "2026-10-24", status: "done" },
  { name: "Cabinets", from: "2026-11-16", to: "2026-11-28", status: "active" },
  { name: "Backsplash", from: "2026-12-01", to: "2026-12-04", status: "next" },
  { name: "Flooring", from: "2026-12-07", to: "2026-12-11", status: "todo" },
  { name: "Paint and trim", from: "2026-12-14", to: "2026-12-18", status: "todo" },
] as const;
export const progress = 42;
export const today = "2026-11-27";

export const messages: ThreadItem[] = [
  { id: "m1", author: "contractor", body: "The cabinets are in. I added six photos to the job.", createdAt: new Date("2026-11-18T21:30:00Z"), memberName: company.contractor },
  { id: "m2", author: "client", body: "They look great. Could we fit two more outlets above the counter?", createdAt: new Date("2026-11-27T15:12:00Z"), memberName: null },
  { id: "m3", author: "contractor", body: "Yes. I sent it as a change so you can see the price first.", createdAt: new Date("2026-11-27T18:06:00Z"), memberName: company.contractor },
];
