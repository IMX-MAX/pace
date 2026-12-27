export type Faq = { q: string; a: string };

export const faqGroups: { id: string; title: string; items: Faq[] }[] = [
  {
    id: "clients",
    title: "Your clients",
    items: [
      { q: "Does my client need an account?", a: "No. They get one private link that works on any phone or computer for the whole renovation. When they sign something, Pace saves their signature, the date and the time." },
      { q: "What if a client forwards the link to their partner?", a: "That's fine and common. Anyone with the link sees the same page. You can see who approved what and when, and you can make a new link any time if the old one ends up somewhere it shouldn't." },
      { q: "Can clients see my costs or profit?", a: "Never. Receipts, internal notes and job costs are only for your team. They never show on the client link." },
      { q: "Do clients pay anything?", a: "No. Clients never pay and never sign up. Your plan covers every client link." },
    ],
  },
  {
    id: "changes",
    title: "Quotes, changes and billing",
    items: [
      { q: "What happens when a change is approved?", a: "The agreed total and the finish date update for both of you, and the change is added to the history with the exact date and time." },
      { q: "Can a client approve the quote from the link?", a: "Yes, if you allow it. They sign with a finger or a mouse, and the signature stays with the quote and prints on it. You can also hide unit prices so the client only sees a total for each part of the work." },
      { q: "How do I know the final bill is right?", a: "Every line on it shows which part of the quote or which change it came from. The final bill is always the original quote plus the changes your client approved." },
      { q: "Does Pace handle HST?", a: "Yes. Pace adds 13% HST to quotes and bills. You can change the rate on each quote, or turn tax off." },
    ],
  },
  {
    id: "setup",
    title: "Setup and your crew",
    items: [
      { q: "Can I bring an existing job in halfway through?", a: "Yes. Enter the original quote, mark the finished work as done and send the link. Carry on from there." },
      { q: "How long does setup take?", a: "Most crews send their first client link within ten minutes. On the Enterprise plan, we set you up and move your jobs over for you." },
      { q: "Who on my team can see what?", a: "You choose. Some people can change everything, some can only look, and crew can only clock in and out. The Pace plan covers 3 people, not counting crew who only clock in. Enterprise has no limit." },
      { q: "Can my crew track their hours?", a: "Yes. They tap Start on their phone, pick the job and tap Stop at the end of the day. The hours count toward what the job costs you, and you can download each week for payroll." },
      { q: "Can we leave notes for each other?", a: "Yes. Type @ and a name on a photo, a to-do or a daily log, and that person gets an alert. Your client never sees these notes." },
      { q: "Can I change what a client sees?", a: "Yes. Every job has its own client page. Put the parts in the order you like, hide what you don't need, and add notes, photos, PDFs and links." },
    ],
  },
  {
    id: "data",
    title: "Price and your information",
    items: [
      { q: "Are prices in Canadian dollars?", a: "Yes. Pace is built in Toronto for Canadian contractors, and every price here is in Canadian dollars. Contractors elsewhere are welcome too." },
      { q: "Can I cancel anytime?", a: "Yes. Monthly plans stop at the end of the month and yearly plans at the end of the year. You can download every job before you go." },
      { q: "Is my information safe?", a: "Your jobs are saved online and backed up every day, so a lost or broken phone doesn't lose your work. Only your team can open your receipts, and only after signing in." },
      { q: "Is there a free plan?", a: "No. The Pace plan is $60 CAD a month, or $50 CAD a month paid yearly, for a crew of three. Book a demo and we'll set up your first job with you." },
    ],
  },
];

export const homeFaq = [faqGroups[0].items[0], faqGroups[0].items[2], faqGroups[1].items[0], faqGroups[2].items[0]];
