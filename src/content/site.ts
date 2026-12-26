import {
  IconClipboardListFilled,
  IconDeviceMobileFilled,
  IconFileDollarFilled,
  IconFileInvoiceFilled,
  IconLockFilled,
  IconPhotoFilled,
  type Icon,
} from "@/lib/icons";

export type NavLink = { href: string; title: string; description: string; icon: Icon };

export const productLinks: NavLink[] = [
  { href: "/product#quotes", title: "Quotes", description: "Itemized, sectioned and approved from a phone.", icon: IconFileDollarFilled },
  { href: "/product#progress", title: "Progress + photos", description: "Phases, schedule and photos clients can see.", icon: IconPhotoFilled },
  { href: "/product#changes", title: "Change orders", description: "Work, price and schedule effect, one tap to approve.", icon: IconClipboardListFilled },
  { href: "/product#billing", title: "Invoices + final bills", description: "Bill each payment, then trace every line.", icon: IconFileInvoiceFilled },
  { href: "/product#portal", title: "Client portal", description: "One private link. No account, ever.", icon: IconDeviceMobileFilled },
  { href: "/product#costs", title: "Private job costs", description: "Budgets, receipts and margin, only for you.", icon: IconLockFilled },
];

export type NavItem = { href: string; label: string; menu?: { href: string; title: string; description: string }[] };

/** The masthead. An item with a menu opens a panel; its own page is the panel's first stop. */
export const navItems: NavItem[] = [
  { href: "/product", label: "Product", menu: productLinks },
  {
    href: "/resources",
    label: "Resources",
    menu: [
      { href: "/resources", title: "Guides and templates", description: "Pricing changes, payment schedules, walkthroughs." },
      { href: "/resources/talk-through-a-quote", title: "Voice quotes and AI tools", description: "Talk through quotes, scan receipts, and draft job updates." },
      { href: "/blog", title: "Blog", description: "What's new, and how to use it on a real job." },
      { href: "/compare", title: "Compare", description: "Pace next to Buildertrend, JobTread and others." },
      { href: "/resources/change-order-template", title: "Change order template", description: "The fields every change needs." },
      { href: "/faq", title: "FAQ", description: "Straight answers about links, billing and data." },
    ],
  },
  { href: "/blog", label: "Blog" },
  { href: "/pricing", label: "Pricing" },
];

/** The phone menu lists pages, not panels. */
export const navLinks = [
  { href: "/product", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/compare", label: "Compare" },
  { href: "/resources", label: "Resources" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
];

export const footerColumns: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/product", label: "Overview" },
      { href: "/product#quotes", label: "Quotes" },
      { href: "/product#changes", label: "Change orders" },
      { href: "/product#billing", label: "Final bills" },
      { href: "/product#portal", label: "Client portal" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/resources", label: "All resources" },
      { href: "/resources/talk-through-a-quote", label: "Talk quotes" },
      { href: "/resources/pace-job-assistant", label: "Job assistant" },
      { href: "/blog", label: "Blog" },
      { href: "/resources/change-order-template", label: "Change order template" },
      { href: "/resources/quote-checklist", label: "Quote checklist" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/compare", label: "Compare" },
      { href: "/demo", label: "Book a demo" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];
