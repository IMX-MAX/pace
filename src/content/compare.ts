/* Read from each company's own pages through search in December 2026. Their sites change, so recheck before editing.
   `null` means we could not confirm it, never that they lack it. */

export const CHECKED = "December 2026";
export type Mark = boolean | string | null;

export type Rival = {
  slug: string;
  name: string;
  /** For a crew of three, on annual billing. */
  price: string;
  basis: string;
  users: string;
  summary: string;
  theirs: string[];
  ours: string[];
  marks: Record<FeatureKey, Mark>;
  sources: { label: string; href: string }[];
};

export const FEATURES = [
  { key: "link", label: "Clients don't need to sign in", pace: true },
  { key: "quotes", label: "Line-by-line quotes", pace: true },
  { key: "changes", label: "Change orders clients approve online", pace: true },
  { key: "selections", label: "Clients pick finishes, with allowances", pace: true },
  { key: "logs", label: "Daily logs", pace: true },
  { key: "costing", label: "Tracks what each job costs you", pace: true },
  { key: "payments", label: "Clients can pay by card", pace: "Not yet" },
  { key: "clock", label: "Time clock for your crew", pace: "Not yet" },
  { key: "unlimited", label: "No limit on people", pace: "Enterprise" },
] as const satisfies readonly { key: string; label: string; pace: Mark }[];
export type FeatureKey = (typeof FEATURES)[number]["key"];

export const PACE = { name: "Pace", price: "$50 CAD", basis: "Three people included, paid yearly", users: "3 included" };

export const rivals: Rival[] = [
  {
    slug: "buildertrend",
    name: "Buildertrend",
    price: "Custom quote",
    basis: "No price on its site. Outside guides disagree, from about US$339 to US$1,099 a month.",
    users: "Unlimited",
    summary: "Buildertrend runs a whole building company: finding work, bids, purchase orders, warranty and bookkeeping. Pace looks after the job and keeps the client in the loop, for a crew that doesn't need the rest.",
    theirs: ["You want bids, purchase orders and warranty claims in one place", "You have a big team, because everyone is included", "Clients need to pay by card today"],
    ours: ["You're a small crew and want to see the price before a sales call", "You want clients to open one link instead of signing in", "You want to send the first quote today"],
    marks: { link: "Clients sign in", quotes: true, changes: true, selections: true, logs: true, costing: true, payments: true, clock: true, unlimited: true },
    sources: [
      { label: "Buildertrend pricing", href: "https://buildertrend.com/pricing/" },
      { label: "Buildertrend client portal", href: "https://buildertrend.com/communication/construction-client-portal/" },
      { label: "Buildertrend builder software", href: "https://buildertrend.com/builder-software/" },
      { label: "Outside estimate: Costbench", href: "https://costbench.com/software/construction-management/buildertrend/" },
      { label: "Outside estimate: Buildertrend Pricing", href: "https://buildertrendpricing.com/" },
    ],
  },
  {
    slug: "jobtread",
    name: "JobTread",
    price: "US$191",
    basis: "US$199, less 20% for paying yearly, plus two people at US$16 each",
    users: "1 included, then per person",
    summary: "JobTread is strong on estimates and budgets, with everything in one plan. It costs more for a crew of three, and the price grows with each person.",
    theirs: ["You want detailed estimates, supplier logins and purchase orders", "You need card payments and a time clock today"],
    ours: ["Three people should cost one price", "You want your client's page to be the simple part", "You'd rather pay in Canadian dollars"],
    marks: { link: null, quotes: true, changes: true, selections: true, logs: true, costing: true, payments: true, clock: true, unlimited: "Per person" },
    sources: [
      { label: "JobTread pricing", href: "https://www.jobtread.com/pricing" },
      { label: "JobTread selections and allowances", href: "https://www.jobtread.com/features/selections" },
      { label: "JobTread customer portals", href: "https://www.jobtread.com/features/customer-portals" },
    ],
  },
  {
    slug: "contractor-foreman",
    name: "Contractor Foreman",
    price: "US$105",
    basis: "Standard plan for three people. The US$49 plan covers one person.",
    users: "3 on Standard",
    summary: "Contractor Foreman packs in a lot for the money, including safety, timecards and purchase orders. Pace does fewer things and spends the effort on what your client sees.",
    theirs: ["You want purchase orders, RFIs and submittals", "You work alone and US$49 fits", "You need card payments and time cards today"],
    ours: ["Your jobs are homes, and the homeowner is the one asking questions", "You want fewer screens to learn", "Three people should cost less than US$105"],
    marks: { link: null, quotes: true, changes: true, selections: null, logs: true, costing: true, payments: true, clock: true, unlimited: "US$332 plan" },
    sources: [
      { label: "Contractor Foreman on its plans", href: "https://contractorforeman.com/best-all-in-one-crm-for-small-construction-crew/" },
      { label: "Contractor Foreman client portal", href: "https://contractorforeman.com/features/project-management/client-portal/" },
      { label: "Contractor Foreman project management", href: "https://contractorforeman.com/project-management/?tab=daily-logs" },
    ],
  },
  {
    slug: "houzz-pro",
    name: "Houzz Pro",
    price: "US$299",
    basis: "Pro at US$199 with one person, plus two at US$50 each",
    users: "1 on Pro, 5 on Teams",
    summary: "Houzz Pro comes with a spot on Houzz, where homeowners look for contractors. If you don't need work from there, you're paying for it anyway.",
    theirs: ["You get work from Houzz, or want to", "You want design tools beside your estimates", "You need card payments and a time clock today"],
    ours: ["Your work comes from referrals", "You'd rather pay monthly than commit to 12 months", "Three people should cost one price"],
    marks: { link: null, quotes: true, changes: true, selections: true, logs: true, costing: true, payments: true, clock: true, unlimited: "Enterprise" },
    sources: [
      { label: "Houzz Pro on JobTread and its own plans", href: "https://pro.houzz.com/for-pros/compare-jobtread-alternative" },
      { label: "Houzz Pro change orders", href: "https://pro.houzz.com/for-pros/software-construction-change-orders" },
      { label: "Houzz Pro job costing", href: "https://pro.houzz.com/for-pros/feature-job-costing" },
    ],
  },
  {
    slug: "jobber",
    name: "Jobber",
    price: "US$87",
    basis: "Core at US$29, plus two people at US$29 each",
    users: "1 on Core, then per person",
    summary: "Jobber, a Canadian company too, is built for service calls: book it, do it, bill it. Pace is built for renovations that run for weeks and change along the way.",
    theirs: ["You run many short visits, like cleaning, lawns or repairs", "You need online booking, card payments and a way to send crews out"],
    ours: ["Your jobs last weeks, not hours", "The price moves mid-job as clients make changes", "The final bill has to match what was agreed"],
    marks: { link: null, quotes: true, changes: null, selections: null, logs: null, costing: "Grow plan", payments: true, clock: true, unlimited: "Per person" },
    sources: [
      { label: "Jobber pricing", href: "https://www.getjobber.com/pricing/" },
      { label: "Jobber progress invoicing", href: "https://help.getjobber.com/en/articles/progress-invoicing/" },
      { label: "Jobber for contractors", href: "https://www.getjobber.com/industries/mechanical-contractor-software/" },
    ],
  },
];

export const getRival = (slug: string) => rivals.find((r) => r.slug === slug);
