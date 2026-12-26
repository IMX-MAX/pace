export type ResourceKind = "guide" | "ai" | "template" | "checklist";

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

export const kindLabel: Record<ResourceKind, string> = { guide: "Guide", ai: "AI tools", template: "Template", checklist: "Checklist" };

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
    slug: "talk-through-a-quote",
    kind: "ai",
    title: "Turn a site walkthrough into a quote by talking",
    summary: "Speak or paste rough notes from your walkthrough and get clean, client-ready quote lines in seconds.",
    minutes: 4,
    body: [
      { p: "Nobody wants to spend an hour retyping kitchen measurements at the kitchen table after a ten-hour day. With talk quotes in Pace, you record a quick walkthrough on your phone or paste rough notes, and Pace builds the draft quote lines for you." },
      { h: "What Pace handles automatically" },
      { list: ["Fixes trade words the microphone misses, like \u201cdemo\u201d instead of \u201cmemo\u201d and \u201cpot lights\u201d instead of \u201cspotlights\u201d", "Does the unit math: \u201csix pot lights at 150 each\u201d becomes qty 6 at $150; \u201csix for 900\u201d divides down to $150 each", "Uses plain units your client understands: sq ft, lf, ft, hr, day, sheet, or simple counts", "Rewrites shorthand into clean descriptions a homeowner can actually read"] },
      { h: "What it will never do" },
      { p: "Pace never invents extra work and never guesses a price. If you forget to mention a price during the walkthrough, that line stays blank for you to fill in before you send it. Your audio recording is never stored once the quote lines are written out." },
      { h: "What to say on site" },
      { list: ["Name the room or section, then walk the items in order", "Say the quantity and either the unit price or the lump sum", "Call out disposal, permits, and allowances right after the room", "Check the draft lines, fill in any missing prices, and hit send when you're ready"] },
    ],
  },
  {
    slug: "pace-job-assistant",
    kind: "ai",
    title: "Using the Pace assistant without losing control of the job",
    summary: "Ask plain questions across your jobs or draft change orders, logs, and schedules that wait for your approval.",
    minutes: 4,
    body: [
      { p: "The Pace assistant reads your live workspace so you don't have to dig through five tabs to check what's blocked or what's overdue. You can ask it questions from anywhere in the app, or open it inside a single job." },
      { h: "Questions worth asking" },
      { list: ["Across all jobs: \u201cWhat needs me today?\u201d, \u201cWhich clients owe me an answer?\u201d, or \u201cWhich invoices are overdue?\u201d", "Inside one job: \u201cWhat's holding this job up?\u201d or \u201cWrite today's log from my notes\u201d", "Estimating: \u201cDraft a quote for a new job\u201d with the client name and scope"] },
      { h: "What it can draft for you" },
      { list: ["Change orders with price difference and schedule impact", "Draft quote lines or a brand-new job with its starter quote", "Daily logs, to-dos, and punch list items", "Schedule shifts, new phases, phase status updates, and job status changes", "Client messages written in your voice"] },
      { h: "Nothing runs until you approve it" },
      { p: "The assistant never sends anything to a client or edits a job behind your back. Every proposed action appears as a review card showing exactly what will change and whether the client will see it. Tap approve to run it, or decline and keep going." },
    ],
  },
  {
    slug: "scan-receipts-into-job-costs",
    kind: "ai",
    title: "Snap a receipt to track job costs in ten seconds",
    summary: "Upload a photo or supplier PDF and Pace reads the vendor, date, items, and tax straight into private job costs.",
    minutes: 3,
    body: [
      { p: "Paper receipts disappear in the truck. With receipt scanning inside Add Cost, you can take a photo from your phone or drop in a supplier PDF right when you leave the counter." },
      { h: "What gets pulled in" },
      { list: ["Vendor name and purchase date", "Every line item with quantity and price", "Subtotal, tax, and total", "The scanned photo or PDF attached to the job for your books"] },
      { h: "Tie spend to your quote sections" },
      { p: "Assign the receipt to the matching quote section so your budget-vs-actual view and projected margin stay honest while the job is still running, not three weeks after closeout." },
      { h: "Always kept private" },
      { p: "Every receipt, line item, and margin stays inside your private back office. Homeowners never see supplier prices, scanned receipts, or profit numbers on their client link." },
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
