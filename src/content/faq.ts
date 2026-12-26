export type Faq = { q: string; a: string };

export const faqGroups: { id: string; title: string; items: Faq[] }[] = [
  {
    id: "clients",
    title: "Your clients",
    items: [
      { q: "Does my client need an account?", a: "No. They get one private link that works on any phone or computer for the whole renovation. Approvals are tied to that link and timestamped." },
      { q: "What if a client forwards the link to their partner?", a: "That's fine and common. Anyone with the link sees the same page. You can see who approved what and when, and you can reissue the link at any time if it ends up somewhere it shouldn't." },
      { q: "Can clients see my costs or margins?", a: "Never. Receipts, internal notes and job costs live in a private section that only your team can open. Nothing private is ever sent to the client link." },
      { q: "Do clients pay anything?", a: "No. Clients never pay and never sign up. Your plan covers every client link." },
    ],
  },
  {
    id: "changes",
    title: "Quotes, changes and billing",
    items: [
      { q: "What happens when a change is approved?", a: "The agreed total and the finish date update for both of you, and the change is added to the history with the exact date and time." },
      { q: "Can a client approve the quote from the link?", a: "Yes, if you allow it. You can also hide unit prices so the client only sees section totals." },
      { q: "How does the final bill trace back?", a: "Each invoice line is tagged with the quote section or change order it came from, so the final bill always equals the original quote plus every approved change." },
      { q: "Does Pace handle HST?", a: "Yes. Quotes and bills calculate 13% HST by default, and you can set the rate per job." },
    ],
  },
  {
    id: "setup",
    title: "Setup and your crew",
    items: [
      { q: "Can I bring an existing job in halfway through?", a: "Yes. Import the original quote, mark finished phases as done and send the link. Anything new from that point is tracked." },
      { q: "How long does setup take?", a: "Most crews send their first client link within ten minutes. Enterprise plans include guided onboarding and data import." },
      { q: "Who on my team can see what?", a: "You choose. Every teammate is an owner, admin, member or viewer, and viewers can look without changing anything. The Pace plan includes 3 users, and Enterprise is unlimited." },
    ],
  },
  {
    id: "data",
    title: "Billing and data",
    items: [
      { q: "Are prices in Canadian dollars?", a: "Yes. Pace is built in Toronto for Canadian contractors, and every price here is in Canadian dollars. Contractors elsewhere are welcome too." },
      { q: "Can I cancel anytime?", a: "Yes. Monthly plans stop at the end of the month and annual plans at the end of the year. You can export every project before you go." },
      { q: "Where is my data stored?", a: "Project data lives in a managed Postgres database with daily backups and point-in-time restore. Photos and receipts are kept with the job, and receipts only open for your signed-in team." },
      { q: "Is there a free plan?", a: "No. The Pace plan is $60 CAD a month, or $50 CAD a month billed annually, for a crew of three. Book a demo and we'll set up your first job with you." },
    ],
  },
];

export const homeFaq = [faqGroups[0].items[0], faqGroups[0].items[2], faqGroups[1].items[0], faqGroups[2].items[0]];
