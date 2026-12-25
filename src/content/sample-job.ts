/* The brand kit's illustrative job, told once and reused by every section of the landing page. */
export const job = { address: "18 Palmer Ave", name: "Kitchen renovation", client: "Maria Alvarez" };

type Item = { name: string; qty: number; unit: string; price: number };

export const quoteSections: { name: string; items: Item[] }[] = [
  {
    name: "Demolition and haul-away",
    items: [
      { name: "Remove cabinets, counters and flooring", qty: 1, unit: "lot", price: 1650 },
      { name: "Bin and haul-away", qty: 2, unit: "bin", price: 600 },
    ],
  },
  {
    name: "Electrical and plumbing",
    items: [
      { name: "Kitchen circuits", qty: 4, unit: "ea", price: 480 },
      { name: "Pot lights", qty: 10, unit: "ea", price: 165 },
      { name: "Sink, dishwasher and gas rough-in", qty: 1, unit: "lot", price: 3170 },
    ],
  },
  {
    name: "Cabinets and counters",
    items: [
      { name: "Shaker cabinets, installed", qty: 22, unit: "lin ft", price: 610 },
      { name: "Laminate counters", qty: 56, unit: "sq ft", price: 80 },
    ],
  },
  { name: "Tile and backsplash", items: [{ name: "Backsplash tile, supplied and set", qty: 58, unit: "sq ft", price: 60 }] },
  { name: "Flooring", items: [{ name: "Vinyl plank, supplied and laid", qty: 284, unit: "sq ft", price: 15 }] },
  {
    name: "Paint and trim",
    items: [
      { name: "Walls and ceiling", qty: 1, unit: "lot", price: 1480 },
      { name: "Trim and doors", qty: 1, unit: "lot", price: 890 },
    ],
  },
];

export const quoteLines = quoteSections.map((s) => ({ name: s.name, price: s.items.reduce((sum, i) => sum + i.qty * i.price, 0) }));
export const quoteTotal = quoteLines.reduce((sum, l) => sum + l.price, 0);

export const pastChanges = [
  { number: 1, title: "Quartz counters", amount: 2850, date: "Oct 14", sent: "2026-10-13T14:20:00Z", decided: "2026-10-14T00:05:00Z" },
  { number: 2, title: "Keep the pantry door", amount: -180, date: "Oct 21", sent: "2026-10-21T13:10:00Z", decided: "2026-10-21T16:42:00Z" },
  { number: 3, title: "Under-cabinet lights", amount: 640, date: "Nov 6", sent: "2026-11-05T19:30:00Z", decided: "2026-11-06T13:15:00Z" },
];

export const outletChange = {
  number: 4,
  title: "Two new kitchen outlets",
  detail: "Above the counter, before the backsplash goes in.",
  amount: 320,
  date: "Nov 27",
  sent: "2026-11-27T18:05:00Z",
  decided: "2026-11-27T21:12:00Z",
};

export const beforeOutlets = quoteTotal + pastChanges.reduce((sum, c) => sum + c.amount, 0);
export const finalTotal = beforeOutlets + outletChange.amount;

export type CostKind = "Materials" | "Labour" | "Subcontractors" | "Other";
export const receipts: { vendor: string; date: string; amount: number; kind: CostKind }[] = [
  { vendor: "Tile and thinset", date: "Nov 24", amount: 1146, kind: "Materials" },
  { vendor: "Crew hours, October and November", date: "Nov 21", amount: 9480, kind: "Labour" },
  { vendor: "Cabinet supplier, balance", date: "Nov 17", amount: 6625, kind: "Materials" },
  { vendor: "Electrical rough-in", date: "Oct 24", amount: 2180, kind: "Subcontractors" },
  { vendor: "Bin rental, two weeks", date: "Oct 9", amount: 540, kind: "Other" },
  { vendor: "Cabinet supplier, deposit", date: "Oct 8", amount: 6625, kind: "Materials" },
];
export const spent = receipts.reduce((sum, r) => sum + r.amount, 0);

export type Chapter = { id: string; label: string; date: string; title: string; body: string };

export const chapters: Chapter[] = [
  {
    id: "quote",
    label: "Quote",
    date: "Oct 5",
    title: "Start with an approved quote.",
    body: "Six sections, one price. Maria opens a link on her phone, reads it and approves. She never makes an account.",
  },
  {
    id: "build",
    label: "Build",
    date: "Nov 18",
    title: "Post the work as it happens.",
    body: "The cabinets are in. I added six photos to the job. Please confirm the handle placement by Friday so we can drill Monday.",
  },
  {
    id: "change",
    label: "Change",
    date: "Nov 27",
    title: "Show the cost before asking for approval.",
    body: "Two new outlets above the counter, before the backsplash goes in. The price, the schedule and the new total arrive together.",
  },
  {
    id: "approval",
    label: "Approval",
    date: "Nov 27",
    title: "Get the change approved. Then start the work.",
    body: "CO-4 approved. We added $320 to the agreed total. The finish date stays the same.",
  },
  {
    id: "bill",
    label: "Bill",
    date: "Dec 19",
    title: "Send a bill they already agreed to.",
    body: "One approved quote and four approved changes add up to the final number. Every line points back to the day Maria said yes.",
  },
];
