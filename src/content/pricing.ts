export type Billing = "monthly" | "annual";

export const clientPlan = {
  name: "Client",
  audience: "For the homeowner on every job",
  features: ["One private link, nothing to sign up for", "Quotes, photos and schedule", "Sign quotes and changes from a phone", "The total, always up to date"],
};

/* Online payment isn't connected yet, so nothing here describes a card being charged. */
export const billingFacts = [
  { title: "One price for the crew", body: "The Pace plan covers three people. You don't pay per job, per client or per approval." },
  { title: "Monthly or yearly", body: "$60 a month, or $600 for the year, in Canadian dollars. Paying yearly works out to $50 a month." },
  { title: "No card to sign up", body: "Sign up, set up a job and send the client link without giving us a card." },
  { title: "Your files stay yours", body: "Download every job, with its photos and receipts, whenever you like." },
];

export const starterPlan = {
  name: "Pace",
  audience: "For crews of up to 3",
  price: { monthly: "$60", annual: "$50" },
  note: { monthly: "Canadian dollars, billed monthly. Cancel anytime.", annual: "Canadian dollars, paid yearly at $600. Cancel anytime." },
  features: [
    "Unlimited jobs and client links",
    "Line-by-line quotes with a payment schedule",
    "Quotes and changes clients sign on their phone",
    "A time clock for your crew",
    "Bill in stages, with a final bill that matches what was agreed",
    "Clients pick finishes, with allowances",
    "Budgets, job costs and receipts, kept private",
    "Daily logs, to-dos and punch lists",
    "Photos, files and one shared schedule",
    "Your logo and colours on client links",
  ],
};

export const enterprisePlan = {
  name: "Enterprise",
  audience: "For builders running many crews",
  features: [
    "Everything in Pace",
    "As many people as you need",
    "As many saved quote templates as you want",
    "We set you up and move your jobs over",
    "Your questions answered first",
  ],
};

export type ComparisonRow = { feature: string; starter: string | boolean; enterprise: string | boolean };

export const comparison: { group: string; rows: ComparisonRow[] }[] = [
  {
    group: "Jobs and clients",
    rows: [
      { feature: "Active jobs", starter: "Unlimited", enterprise: "Unlimited" },
      { feature: "Client links (nothing to sign up for)", starter: "Unlimited", enterprise: "Unlimited" },
      { feature: "Team members", starter: "3", enterprise: "Unlimited" },
    ],
  },
  {
    group: "Quotes, changes and billing",
    rows: [
      { feature: "Line-by-line quotes and payment schedules", starter: true, enterprise: true },
      { feature: "Quotes and changes clients sign on their phone", starter: true, enterprise: true },
      { feature: "Time clock, free for crew", starter: true, enterprise: true },
      { feature: "Clients pick finishes, with allowances", starter: true, enterprise: true },
      { feature: "Bill in stages as the job moves along", starter: true, enterprise: true },
      { feature: "Final bill checked against what was agreed", starter: true, enterprise: true },
      { feature: "Quote templates", starter: "5", enterprise: "Unlimited" },
    ],
  },
  {
    group: "Running the job",
    rows: [
      { feature: "Private job costs, receipts, notes", starter: true, enterprise: true },
      { feature: "What you planned to spend and what you spent", starter: true, enterprise: true },
      { feature: "Daily logs, to-dos and punch lists", starter: true, enterprise: true },
      { feature: "Job files", starter: true, enterprise: true },
      { feature: "One schedule for all your jobs", starter: true, enterprise: true },
      { feature: "Choose who can see and change what", starter: true, enterprise: true },
      { feature: "Your logo and colours on client links", starter: true, enterprise: true },
    ],
  },
  {
    group: "Support",
    rows: [
      { feature: "Email support", starter: true, enterprise: true },
      { feature: "We set you up and move your jobs over", starter: false, enterprise: true },
      { feature: "Your questions answered first", starter: false, enterprise: true },
    ],
  },
];
