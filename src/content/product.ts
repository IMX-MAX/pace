export type Feature = {
  id: string;
  title: string;
  lead: string;
  points: { title: string; body: string }[];
  /** A guide that goes further. */
  more?: { href: string; label: string };
};

export const features: Feature[] = [
  {
    id: "quotes",
    title: "Itemized quotes your client can approve from their phone.",
    lead: "Build by section with line items, quantities and unit prices. Pace adds HST, splits the payment schedule and tells you when the client opens it.",
    points: [
      { title: "Sections and line items", body: "Demolition, electrical, cabinets: each with its own subtotal." },
      { title: "Payment schedule", body: "Deposit, rough-in and final walkthrough, calculated as you edit." },
      { title: "Choose what clients see", body: "Show unit prices or section totals only." },
      { title: "Know when it's opened", body: "Viewed or not opened, so you time the follow-up." },
    ],
  },
  {
    id: "voice",
    title: "Say the job out loud. Get the quote lines.",
    lead: "Talk through the work from the site or the truck. Pace writes the sections and lines, and nothing goes on the quote until you add it.",
    points: [
      { title: "Voice quotes", body: "Items, quantities and prices, from a short recording." },
      { title: "Receipt scans", body: "Photograph a receipt and check what was read before saving." },
      { title: "An assistant that knows your jobs", body: "Ask who owes you an answer or which invoices are late." },
      { title: "You approve every change", body: "It drafts. You decide what's saved or sent." },
    ],
    more: { href: "/resources/talk-through-a-quote", label: "See how to talk through a quote" },
  },
  {
    id: "progress",
    title: "Progress your client can see without calling you.",
    lead: "Every phase is done, in progress, next or upcoming, with dates. Post photos from site and they land on the client link right away.",
    points: [
      { title: "Plain-language status", body: "\u201cDrywall is going up this week\u201d sits at the top of the client link." },
      { title: "Schedule across jobs", body: "A 4-week view of every crew, with blocked phases in amber." },
      { title: "Daily logs and photos", body: "Who was there, what got done, what held it up. Share a day or keep it private." },
      { title: "Decisions that block work", body: "Grout colors and fixtures, with due dates and nudges." },
    ],
  },
  {
    id: "changes",
    title: "Send changes through the project, not a text thread.",
    lead: "Each change shows the work, the price difference and the effect on the schedule. The client approves in one tap and the agreed total updates on both sides.",
    points: [
      { title: "Numbered automatically", body: "CO-1, CO-2, CO-3, in order." },
      { title: "Price and schedule together", body: "New agreed total and finish date before they decide." },
      { title: "Timestamped history", body: "When it was sent, and when it was approved or declined." },
      { title: "Selections with allowances", body: "Clients pick a finish. If it costs more than you allowed, the difference becomes a change to approve." },
    ],
  },
  {
    id: "billing",
    title: "A final bill that traces to every dollar agreed.",
    lead: "Every line is tagged with the quote section or change order it came from. Pace checks the bill matches the agreed total before you send it.",
    points: [
      { title: "Source on every line", body: "\u201cQuote §3\u201d or \u201cCO-1 · Oct 14\u201d." },
      { title: "Reconciliation check", body: "A green match or a red mismatch, before the client sees it." },
      { title: "Progress invoices", body: "Bill the deposit and each milestone from the approved quote. The final bill asks for the rest." },
      { title: "How we got here", body: "A dated trail of every approval, attached to the bill." },
    ],
  },
  {
    id: "portal",
    title: "One link for the whole renovation. No account.",
    lead: "Your client opens the same private page from the first quote to the final walkthrough, on any phone or computer.",
    points: [
      { title: "Now, next and to decide", body: "The current phase, what's coming and anything waiting on them." },
      { title: "What's included", body: "The approved quote by section, plus the files you share." },
      { title: "Their total", body: "Original quote plus every approved change." },
      { title: "Every change, and when", body: "The same history you see." },
    ],
  },
  {
    id: "costs",
    title: "Receipts, notes and margin stay yours.",
    lead: "Materials, labour, subcontractors and permits live in a private section next to the job. None of it ever appears on the client link.",
    points: [
      { title: "Receipts", body: "Vendor, date and amount, attached to the job." },
      { title: "Projected margin", body: "Spent to date against the agreed total." },
      { title: "Internal notes", body: "\u201cMaria works from home Tue/Thu, keep saw work to mornings.\u201d" },
      { title: "Budget and actual", body: "What each quote section sold for, what you planned and what you've spent." },
    ],
  },
];
