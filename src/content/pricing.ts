export type Billing = "monthly" | "annual";

export const clientPlan = {
  name: "Client",
  audience: "For the homeowner on every job",
  features: ["One private link, no account", "Quotes, photos and schedule", "Approve changes from a phone", "Every total, up to date"],
};

/* Online payment isn't connected yet, so nothing here describes a card being charged. */
export const billingFacts = [
  { title: "One price for the crew", body: "The Pace plan covers three people. You don't pay per job, per client or per approval." },
  { title: "Monthly or annual", body: "$60 a month, or $600 for the year. Annual works out to $50 a month." },
  { title: "No card to sign up", body: "Create your workspace, set up a job and send the client link without entering payment details." },
  { title: "Leave with your records", body: "Export every job as a ZIP, with the photos and receipts, whenever you like." },
];

export const starterPlan = {
  name: "Pace",
  audience: "For crews of up to 3",
  price: { monthly: "$60", annual: "$50" },
  note: { monthly: "Billed monthly. Cancel anytime.", annual: "Billed annually at $600. Cancel anytime." },
  features: [
    "Unlimited jobs and client links",
    "Itemized quotes with payment schedules",
    "Change orders with one-tap approval",
    "Final bills traced to every change",
    "Private job costs, receipts and notes",
    "Progress photos and schedules",
  ],
};

export const enterprisePlan = {
  name: "Enterprise",
  audience: "For builders running many crews",
  features: [
    "Everything in Pace",
    "Unlimited users",
    "Shared schedule across every job",
    "Roles for leads, office and subs",
    "Your branding on client links",
    "Onboarding and priority support",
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
      { feature: "Final bill tracing", starter: true, enterprise: true },
      { feature: "Quote templates", starter: "5", enterprise: "Unlimited" },
    ],
  },
  {
    group: "Back office",
    rows: [
      { feature: "Private job costs, receipts, notes", starter: true, enterprise: true },
      { feature: "Shared schedule across all jobs", starter: false, enterprise: true },
      { feature: "Roles for leads, office and subs", starter: false, enterprise: true },
      { feature: "Your branding on client links", starter: false, enterprise: true },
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
