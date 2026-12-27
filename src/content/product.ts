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
    title: "Clear quotes your client can approve from their phone.",
    lead: "List the work room by room or trade by trade, with a price for each line. Pace adds the HST, works out the payments and tells you when your client opens it.",
    points: [
      { title: "Sorted by type of work", body: "Demolition, electrical, cabinets: each with its own total." },
      { title: "Payment schedule", body: "Deposit, rough-in and final walkthrough, worked out for you as you go." },
      { title: "Choose what clients see", body: "Show the price of every item, or just the total for each part." },
      { title: "Know when it's opened", body: "See if they've looked at it yet, so you know when to call." },
    ],
  },
  {
    id: "voice",
    title: "Say the job out loud. Get a written quote.",
    lead: "Talk through the work from the site or the truck. Pace writes it up, and nothing goes on the quote until you say so.",
    points: [
      { title: "Quotes by voice", body: "Items, quantities and prices, from a short recording." },
      { title: "Receipts from a photo", body: "Take a picture of a receipt. Pace fills in the details and you check them." },
      { title: "An assistant that knows your jobs", body: "Ask who owes you an answer or which invoices are late." },
      { title: "You approve every change", body: "Pace writes a first version. You decide what gets saved or sent." },
    ],
    more: { href: "/resources/talk-through-a-quote", label: "See how to talk through a quote" },
  },
  {
    id: "progress",
    title: "Progress your client can see without calling you.",
    lead: "Your client sees what's done, what's happening now and what's next, with dates. Photos you post from site show up on their link right away.",
    points: [
      { title: "What's happening, in plain words", body: "\u201cDrywall is going up this week\u201d sits at the top of the client link." },
      { title: "Schedules that fill themselves in", body: "Pick kitchen, bathroom or basement and a start date. Every phase gets its dates, and you adjust from there." },
      { title: "Daily logs and photos", body: "Who was there, what got done, what held it up. Share a day or keep it private." },
      { title: "Draw on a photo", body: "Circle the problem, add an arrow or write a note. Show your client, or keep it for the crew." },
    ],
  },
  {
    id: "changes",
    title: "Get changes approved before you do the work.",
    lead: "Each change shows the work, what it costs and any extra days. Your client signs on their phone, and you both see the new total.",
    points: [
      { title: "Numbered automatically", body: "CO-1, CO-2, CO-3, in order." },
      { title: "Price and days together", body: "They see the new total and finish date before they decide." },
      { title: "The date and time, saved", body: "When it was sent, and when it was approved or declined." },
      { title: "Finishes and allowances", body: "Clients pick from pictures and prices. If it costs more than you allowed, the difference becomes a change to approve." },
    ],
  },
  {
    id: "billing",
    title: "A final bill with no surprises.",
    lead: "Every line shows which part of the quote or which change it came from. Pace checks that the bill matches what was agreed before you send it.",
    points: [
      { title: "Where each line came from", body: "Part 3 of the quote, or the change they approved on Oct 14." },
      { title: "Checked for you", body: "Green if it adds up, red if it doesn't, before your client sees it." },
      { title: "Bill in stages", body: "Bill the deposit and each payment as the job moves along. The final bill asks for the rest." },
      { title: "How we got here", body: "A dated list of everything they approved, right beside the bill." },
    ],
  },
  {
    id: "portal",
    title: "One link for the whole renovation. Nothing to sign up for.",
    lead: "Your client opens the same private page from the first quote to the final walkthrough, on any phone or computer.",
    points: [
      { title: "Now, next and to decide", body: "What's happening, what's coming and anything you need them to answer." },
      { title: "What's included", body: "The quote they approved, plus any files you share." },
      { title: "Their total", body: "Original quote plus every approved change." },
      { title: "Every change, and when", body: "The same history you see." },
    ],
  },
  {
    id: "costs",
    title: "Your receipts, notes and profit stay private.",
    lead: "Materials, labour, subcontractors and permits are kept with the job, where only your team can see them. None of it ever shows on the client link.",
    points: [
      { title: "Receipts", body: "Store, date and amount, kept with the job." },
      { title: "Expected profit", body: "What you've spent so far next to what the client is paying." },
      { title: "Notes to your team", body: "Type @ and a name on a photo, a to-do or a daily log, and they get an alert." },
      { title: "Planned and spent", body: "For each part of the job: what you charged, what you planned to spend and what you've spent." },
    ],
  },
];
