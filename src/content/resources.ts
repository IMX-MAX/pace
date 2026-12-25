export type ResourceKind = "guide" | "template" | "checklist";

/** One piece of an article, in reading order. */
export type Block = { h?: string; p?: string; list?: string[] };

export type Resource = {
  slug: string;
  kind: ResourceKind;
  title: string;
  summary: string;
  minutes: number;
  body: Block[];
};

export const kindLabel: Record<ResourceKind, string> = { guide: "Guide", template: "Template", checklist: "Checklist" };

export const resources: Resource[] = [
  {
    slug: "how-to-price-change-orders",
    kind: "guide",
    title: "How to price a change order without losing the client",
    summary: "Material, labour, schedule and a fair markup, explained in a way homeowners accept.",
    minutes: 6,
    body: [
      { p: "Most change-order arguments are about surprise, not price. The client agrees to the work in the moment, then sees the total weeks later. The fix is to show the price, the schedule effect and the new agreed total before anything is built." },
      { h: "Price it the same way every time" },
      { list: ["Materials at cost, plus your standard markup", "Labour in hours at your crew rate", "Any trade or permit you'll need to bring back", "A line for disposal or rework if you're undoing finished work"] },
      { h: "Show the schedule effect" },
      { p: "Two extra outlets might only cost $420, but if they move the electrical inspection they also move the finish date. Say so up front: \u201c+1 day\u201d is easier to accept before work starts than after." },
      { h: "Get approval before you start" },
      { p: "A text that says \u201csounds good\u201d isn't an approval. Send the change through the project so the approval is tied to the job, timestamped, and shows up on the final bill." },
    ],
  },
  {
    slug: "client-communication-playbook",
    kind: "guide",
    title: "The weekly update that stops \u201cwhat's next?\u201d calls",
    summary: "A simple rhythm for keeping homeowners informed: status, next step and decisions.",
    minutes: 5,
    body: [
      { p: "Homeowners call when they don't know what's happening. One short update a week, in the same place, removes most of those calls." },
      { h: "Three lines are enough" },
      { list: ["Now: what the crew is working on this week", "Next: what starts after that, with a date", "To decide: anything that will hold up work if it isn't answered"] },
      { h: "Add photos from site" },
      { p: "A photo of the rough-in before the drywall goes up answers questions you'll otherwise get at the walkthrough. Date it and tie it to the phase." },
      { h: "Ask for decisions early" },
      { p: "Give every decision a due date tied to the phase it blocks. \u201cGrout color by Dec 9, or flooring moves\u201d is clear and fair." },
    ],
  },
  {
    slug: "change-order-template",
    kind: "template",
    title: "Change order template",
    summary: "The fields every change order needs, in the order a homeowner reads them.",
    minutes: 3,
    body: [
      { p: "Copy this structure into any tool, or use it as-is in Pace. Every field is there because a client asked about it at the final bill." },
      { h: "Fields" },
      { list: ["Number (CO-1, CO-2…) and date sent", "What's changing, in one plain sentence", "Why: client request, site condition or code requirement", "Price difference, with materials and labour if the client asks", "Schedule effect in working days", "New agreed total if approved", "Approve / decline, with the date and time recorded"] },
      { h: "Example" },
      { p: "CO-3 · Dec 2. Two extra outlets on the island at client request. +$420 (materials $96, labour 4 h). +1 day. New agreed total $40,449." },
    ],
  },
  {
    slug: "quote-checklist",
    kind: "checklist",
    title: "Quote checklist before you hit send",
    summary: "Fourteen things to check so the quote you send is the one you build.",
    minutes: 4,
    body: [
      { h: "Scope" },
      { list: ["Every room and surface is named", "Demolition and disposal are their own section", "Permits and inspections are listed, with who pulls them", "Allowances are stated as a dollar amount, not \u201cTBD\u201d"] },
      { h: "Price" },
      { list: ["Section totals add up to the quote total", "HST is shown separately", "Payment schedule is tied to milestones, not dates", "Deposit amount is stated"] },
      { h: "Schedule" },
      { list: ["Start date and expected finish are stated", "Client decisions are listed with due dates", "Long-lead items (cabinets, counters) have order dates"] },
      { h: "Client" },
      { list: ["What's not included is written down", "How changes will be handled is explained", "There is one link where all of this will live"] },
    ],
  },
  {
    slug: "final-walkthrough-checklist",
    kind: "checklist",
    title: "Final walkthrough checklist",
    summary: "Close the job cleanly: punch list, documents and a bill that matches.",
    minutes: 4,
    body: [
      { h: "Before the client arrives" },
      { list: ["Punch list walked with your lead", "Site cleaned and protection removed", "Manuals and warranties collected"] },
      { h: "With the client" },
      { list: ["Walk every room in quote order", "Note any deficiencies with a photo and a date", "Show how to operate new fixtures and thermostats"] },
      { h: "Close out" },
      { list: ["Final bill matches the original quote plus approved changes", "Payments received are listed", "Warranty start date is written on the bill"] },
    ],
  },
  {
    slug: "deposit-and-payment-schedule-template",
    kind: "template",
    title: "Deposit and payment schedule template",
    summary: "A milestone-based schedule that keeps cash flow ahead of costs.",
    minutes: 3,
    body: [
      { p: "Tie payments to milestones the client can see, not to dates. When the milestone is marked done on the project, the payment is due." },
      { h: "A common split" },
      { list: ["Deposit on approval: enough to order long-lead materials", "Rough-in complete: about 40% of the total", "Final walkthrough: the balance, including approved changes"] },
      { h: "Approved changes" },
      { p: "Add approved changes to the final payment by default. Large changes can carry their own deposit." },
    ],
  },
];

export const getResource = (slug: string) => resources.find((r) => r.slug === slug);
