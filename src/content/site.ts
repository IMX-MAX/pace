import {
  IconClipboardListFilled,
  IconDeviceMobileFilled,
  IconFileDollarFilled,
  IconFileInvoiceFilled,
  IconLockFilled,
  IconMicrophone,
  IconPhotoFilled,
  type Icon,
} from "@/lib/icons";

export type NavLink = { href: string; title: string; description: string; icon: Icon };

export const productLinks: NavLink[] = [
  { href: "/product#quotes", title: "Quotes", description: "Priced line by line, approved from a phone.", icon: IconFileDollarFilled },
  { href: "/product#voice", title: "Quotes by voice", description: "Say the work out loud. Pace writes it up.", icon: IconMicrophone },
  { href: "/product#changes", title: "Change orders", description: "The work, the price and any extra days. Clients sign on their phone.", icon: IconClipboardListFilled },
  { href: "/product#progress", title: "Progress + photos", description: "Dates and photos your client can see.", icon: IconPhotoFilled },
  { href: "/product#billing", title: "Invoices + final bills", description: "Bill as you go. Nothing on the last bill is a surprise.", icon: IconFileInvoiceFilled },
  { href: "/product#portal", title: "Client link", description: "One private page. Nothing for them to sign up for.", icon: IconDeviceMobileFilled },
  { href: "/product#costs", title: "Private job costs", description: "Budgets, receipts and profit. Only you see them.", icon: IconLockFilled },
];

export type NavItem = { href: string; label: string; menu?: { href: string; title: string; description: string }[] };

/** The masthead. An item with a menu opens a panel; its own page is the panel's first stop. */
export const navItems: NavItem[] = [
  { href: "/product", label: "Product", menu: [...productLinks, { href: "/demo", title: "Book a free demo", description: "Twenty minutes, using one of your jobs." }] },
  {
    href: "/resources",
    label: "Resources",
    menu: [
      { href: "/resources", title: "Guides and templates", description: "Pricing extras, getting paid, wrapping up a job." },
      { href: "/blog", title: "Blog", description: "What's new, and how to use it on a real job." },
      { href: "/compare", title: "Compare", description: "Pace next to Buildertrend, JobTread and others." },
      { href: "/faq", title: "Common questions", description: "Straight answers to common questions." },
      { href: "/resources/change-order-template", title: "Change order template", description: "What to write down for every change." },
      { href: "/resources/quote-checklist", title: "Quote checklist", description: "What to check before you send it." },
    ],
  },
  { href: "/pricing", label: "Pricing" },
];

/** The phone menu lists pages, not panels, under the same three headings. */
export const navLinks: { href: string; label: string; under?: boolean }[] = [
  { href: "/product", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/resources", label: "Resources" },
  { href: "/blog", label: "Blog", under: true },
  { href: "/compare", label: "Compare", under: true },
  { href: "/faq", label: "Common questions", under: true },
];

export const footerColumns: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/product", label: "Overview" },
      { href: "/product#quotes", label: "Quotes" },
      { href: "/product#voice", label: "Quotes by voice" },
      { href: "/product#changes", label: "Change orders" },
      { href: "/product#billing", label: "Final bills" },
      { href: "/product#portal", label: "Client link" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/resources", label: "All guides" },
      { href: "/blog", label: "Blog" },
      { href: "/resources/change-order-template", label: "Change order template" },
      { href: "/resources/quote-checklist", label: "Quote checklist" },
      { href: "/faq", label: "Common questions" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/compare", label: "Compare" },
      { href: "/demo", label: "Book a free demo" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];
