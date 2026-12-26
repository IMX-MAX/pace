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

export const kindLabel: Record<ResourceKind, string> = { guide: "Guide", ai: "Time saver", template: "Template", checklist: "Checklist" };

export const resources: Resource[] = [
  {
    slug: "how-to-price-change-orders",
    kind: "guide",
    title: "How to price a change order without losing the client",
    summary: "Materials, labour, extra days and a fair markup, explained so homeowners say yes.",
    minutes: 6,
    body: [
      { p: "Most change-order arguments are about surprise, not price. The client agrees to the work in the moment, then sees the total weeks later. The fix is to show the price, any extra days and the new total before anything is built." },
      { h: "Price it the same way every time" },
      { list: ["Materials at cost, plus your standard markup", "Labour in hours at your crew rate", "Any trade or permit you'll need to bring back", "A line for disposal or rework if you're undoing finished work"] },
      { h: "Show the extra days" },
      { p: "Two extra outlets might only cost $420, but if they move the electrical inspection they also move the finish date. Say so up front: \u201c+1 day\u201d is easier to accept before work starts than after." },
      { h: "Get approval before you start" },
      { p: "A text that says \u201csounds good\u201d isn't an approval. Send the change in Pace, so the approval is saved with the job, with the date and time, and shows up on the final bill." },
    ],
  },
  {
    slug: "talk-through-a-quote",
    kind: "ai",
    title: "Turn a site walkthrough into a quote by talking",
    summary: "Speak or paste rough notes from your walkthrough and get a clean, written quote in seconds.",
    minutes: 4,
    body: [
      { p: "Nobody wants to spend an hour retyping kitchen measurements at the kitchen table after a ten-hour day. In Pace, you talk through the job on your phone or paste rough notes, and Pace writes the quote for you to check." },
      { h: "What Pace does for you" },
      { list: ["Fixes trade words the microphone misses, like \u201cdemo\u201d instead of \u201cmemo\u201d and \u201cpot lights\u201d instead of \u201cspotlights\u201d", "Does the math: \u201csix pot lights at 150 each\u201d becomes 6 at $150; \u201csix for 900\u201d divides down to $150 each", "Uses plain units your client understands: sq ft, lf, ft, hr, day, sheet, or simple counts", "Turns shorthand into plain words a homeowner can read"] },
      { h: "What it will never do" },
      { p: "Pace never invents extra work and never guesses a price. If you forget to mention a price during the walkthrough, that line stays blank for you to fill in before you send it. Your audio recording is never stored once the quote is written." },
      { h: "What to say on site" },
      { list: ["Name the room or section, then walk the items in order", "Say how many, and either the price for each or the price for all of it", "Call out disposal, permits, and allowances right after the room", "Check what Pace wrote, fill in any missing prices, and hit send when you're ready"] },
    ],
  },
  {
    slug: "pace-job-assistant",
    kind: "ai",
    title: "Let the Pace assistant do the typing",
    summary: "Ask it questions about your jobs, or have it write up changes and daily logs. Nothing goes out until you approve it.",
    minutes: 4,
    body: [
      { p: "The Pace assistant knows your jobs, so you don't have to dig around to find out what's held up or overdue. You can ask it questions from anywhere in the app, or open it inside a single job." },
      { h: "Questions worth asking" },
      { list: ["Across all jobs: \u201cWhat needs me today?\u201d, \u201cWhich clients owe me an answer?\u201d, or \u201cWhich invoices are overdue?\u201d", "Inside one job: \u201cWhat's holding this job up?\u201d or \u201cWrite today's log from my notes\u201d", "Quoting: \u201cDraft a quote for a new job\u201d with the client's name and the work"] },
      { h: "What it can write for you" },
      { list: ["Change orders with the price and any extra days", "Lines on a quote, or a new job with a first quote", "Daily logs, to-dos, and punch list items", "Moving dates, adding work to the schedule and marking work as done", "Client messages written in your voice"] },
      { h: "Nothing happens until you approve it" },
      { p: "The assistant never sends anything to a client or edits a job behind your back. It shows you exactly what will change and whether your client will see it. Tap approve to go ahead, or decline and keep going." },
    ],
  },
  {
    slug: "scan-receipts-into-job-costs",
    kind: "ai",
    title: "Snap a receipt to track job costs in ten seconds",
    summary: "Take a photo and Pace fills in the store, date, items and tax. Only you see it.",
    minutes: 3,
    body: [
      { p: "Paper receipts disappear in the truck. In Pace, press Add cost and take a photo right when you leave the counter. A PDF from your supplier works too." },
      { h: "What Pace fills in" },
      { list: ["Store name and date", "Every item, how many and the price", "Subtotal, tax, and total", "The scanned photo or PDF attached to the job for your books"] },
      { h: "See which part of the job it was for" },
      { p: "Match the receipt to a part of the quote, like cabinets or tile. You'll see if you're over budget while the job is still going, not three weeks after it's done." },
      { h: "Always kept private" },
      { p: "Only your team sees receipts and costs. Homeowners never see supplier prices, receipts or your profit." },
    ],
  },
  {
    slug: "client-communication-playbook",
    kind: "guide",
    title: "The weekly update that stops \u201cwhat's next?\u201d calls",
    summary: "A simple weekly habit: what's happening, what's next and what you need from them.",
    minutes: 5,
    body: [
      { p: "Homeowners call when they don't know what's happening. One short update a week, in the same place, removes most of those calls." },
      { h: "Three lines are enough" },
      { list: ["Now: what the crew is working on this week", "Next: what starts after that, with a date", "To decide: anything that will hold up work if it isn't answered"] },
      { h: "Add photos from site" },
      { p: "A photo of the rough-in before the drywall goes up answers questions you'll otherwise get at the walkthrough. Add the date and what it shows." },
      { h: "Ask for decisions early" },
      { p: "Give every decision a due date, and say what it holds up. \u201cGrout colour by Dec 9, or flooring moves\u201d is clear and fair." },
    ],
  },
  {
    slug: "change-order-template",
    kind: "template",
    title: "Change order template",
    summary: "What to write on every change order, in the order a homeowner reads it.",
    minutes: 3,
    body: [
      { p: "Copy this onto paper or into an email, or use it as is in Pace. Everything here is something clients ask about when the final bill comes." },
      { h: "What to include" },
      { list: ["Number (CO-1, CO-2…) and date sent", "What's changing, in one plain sentence", "Why: client request, site condition or code requirement", "What it adds or takes off, with materials and labour if the client asks", "Extra working days, if any", "New agreed total if approved", "Approve / decline, with the date and time recorded"] },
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
      { h: "The work" },
      { list: ["Every room and surface is named", "Demolition and disposal are their own section", "Permits and inspections are listed, with who pulls them", "Allowances are stated as a dollar amount, not \u201cTBD\u201d"] },
      { h: "Price" },
      { list: ["Section totals add up to the quote total", "HST is shown separately", "Payments are tied to finished work, not dates", "Deposit amount is stated"] },
      { h: "Schedule" },
      { list: ["Start date and expected finish are stated", "Client decisions are listed with due dates", "Items that take a while to arrive (cabinets, counters) have order dates"] },
      { h: "Client" },
      { list: ["What's not included is written down", "How changes will be handled is explained", "The client knows where to find all of this later"] },
    ],
  },
  {
    slug: "final-walkthrough-checklist",
    kind: "checklist",
    title: "Final walkthrough checklist",
    summary: "Finish the job cleanly: punch list, documents and a bill that matches.",
    minutes: 4,
    body: [
      { h: "Before the client arrives" },
      { list: ["Punch list walked with your lead", "Site cleaned and protection removed", "Manuals and warranties collected"] },
      { h: "With the client" },
      { list: ["Walk every room in quote order", "Note any deficiencies with a photo and a date", "Show how to operate new fixtures and thermostats"] },
      { h: "Wrap up" },
      { list: ["Final bill matches the original quote plus approved changes", "Payments received are listed", "Warranty start date is written on the bill"] },
    ],
  },
  {
    slug: "deposit-and-payment-schedule-template",
    kind: "template",
    title: "Deposit and payment schedule template",
    summary: "Get paid as the work gets done, so you're not covering costs yourself.",
    minutes: 3,
    body: [
      { p: "Tie payments to work the client can see, not to dates. When that part is done, the payment is due." },
      { h: "A common split" },
      { list: ["Deposit on approval: enough to order cabinets, counters and anything else that takes a while", "Rough-in complete: about 40% of the total", "Final walkthrough: the balance, including approved changes"] },
      { h: "Approved changes" },
      { p: "Add approved changes to the final payment unless you've agreed something else. Large changes can carry their own deposit." },
    ],
  },
];

export const getResource = (slug: string) => resources.find((r) => r.slug === slug);
