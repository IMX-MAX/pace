export type Billing = "monthly" | "annual";

export const clientPlan = {
  name: "Client",
  audience: "For the homeowner on every job",
  features: ["One private link, no account", "Quotes, photos and schedule", "Approve changes from a phone", "Every total, up to date"],
};

/* Online payment isn't connected yet, so nothing here describes a card being charged. */
export const billingFacts = [
  { title: "One price for the crew", body: "The Pace plan covers three people. You don't pay per job, per client or per approval." },
  { title: "Monthly or annual", body: "$60 a month, or $600 for the year, in Canadian dollars. Annual works out to $50 a month." },
  { title: "No card to sign up", body: "Create your workspace, set up a job and send the client link without entering payment details." },
  { title: "Leave with your records", body: "Export every job as a ZIP, with the photos and receipts, whenever you like." },
];

export const starterPlan = {
  name: "Pace",
  audience: "For crews of up to 3",
  price: { monthly: "$60", annual: "$50" },
  note: { monthly: "Canadian dollars, billed monthly. Cancel anytime.", annual: "Canadian dollars, billed annually at $600. Cancel anytime." },
  features: [
    "Unlimited jobs and client links",
    "Itemized quotes with payment schedules",
    "Change orders with one-tap approval",
    "Progress invoices and a traced final bill",
    "Selections with allowances",
    "Budgets, job costs and receipts, kept private",
    "Daily logs, to-dos and punch lists",
    "Photos, files and one shared schedule",
    "Your branding on client links",
  ],
};

export const enterprisePlan = {
  name: "Enterprise",
  audience: "For builders running many crews",
  features: [
    "Everything in Pace",
    "Unlimited users",
    "Unlimited quote templates",
    "Guided onboarding and data import",
    "Priority support",
  ],
};

export type ComparisonRow = { feature: string; starter: string | boolean; enterprise: string | boolean };

export const comparison: { group: string; rows: ComparisonRow[] }[] = [
  {
    group: "Jobs and clients",
    rows: [
      { feature: "Active jobs", starter: "Unlimited", enterprise: "Unlimited" },
      { feature: "Client links (no account)", starter: "Unlimited", enterprise: "Unlimited" },
      { feature: "Team members", starter: "3", enterprise: "Unlimited" },
    ],
  },
  {
    group: "Quotes, changes and billing",
    rows: [
      { feature: "Itemized quotes + payment schedules", starter: true, enterprise: true },
      { feature: "Change orders with one-tap approval", starter: true, enterprise: true },
      { feature: "Selections with allowances", starter: true, enterprise: true },
      { feature: "Progress invoices", starter: true, enterprise: true },
      { feature: "Final bill tracing", starter: true, enterprise: true },
      { feature: "Quote templates", starter: "5", enterprise: "Unlimited" },
    ],
  },
  {
    group: "Back office",
    rows: [
      { feature: "Private job costs, receipts, notes", starter: true, enterprise: true },
      { feature: "Budget and actual by quote section", starter: true, enterprise: true },
      { feature: "Daily logs, to-dos and punch lists", starter: true, enterprise: true },
      { feature: "Job files", starter: true, enterprise: true },
      { feature: "Shared schedule across all jobs", starter: true, enterprise: true },
      { feature: "Owner, admin, member and viewer roles", starter: true, enterprise: true },
      { feature: "Your branding on client links", starter: true, enterprise: true },
    ],
  },
  {
    group: "Support",
    rows: [
      { feature: "Email support", starter: true, enterprise: true },
      { feature: "Guided onboarding + data import", starter: false, enterprise: true },
      { feature: "Priority support", starter: false, enterprise: true },
    ],
  },
];
