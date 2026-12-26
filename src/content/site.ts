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
  { href: "/product#quotes", title: "Quotes", description: "Itemized, sectioned and approved from a phone.", icon: IconFileDollarFilled },
  { href: "/product#voice", title: "Voice quotes + AI", description: "Say the items. Pace writes the lines.", icon: IconMicrophone },
  { href: "/product#changes", title: "Change orders", description: "Work, price and schedule effect, one tap to approve.", icon: IconClipboardListFilled },
  { href: "/product#progress", title: "Progress + photos", description: "Phases, schedule and photos clients can see.", icon: IconPhotoFilled },
  { href: "/product#billing", title: "Invoices + final bills", description: "Bill each payment, then trace every line.", icon: IconFileInvoiceFilled },
  { href: "/product#portal", title: "Client portal", description: "One private link. No account, ever.", icon: IconDeviceMobileFilled },
  { href: "/product#costs", title: "Private job costs", description: "Budgets, receipts and margin, only for you.", icon: IconLockFilled },
];

export type NavItem = { href: string; label: string; menu?: { href: string; title: string; description: string }[] };

/** The masthead. An item with a menu opens a panel; its own page is the panel's first stop. */
export const navItems: NavItem[] = [
  { href: "/product", label: "Product", menu: [...productLinks, { href: "/demo", title: "Book a free demo", description: "Twenty minutes, using one of your jobs." }] },
  {
    href: "/resources",
    label: "Resources",
    menu: [
      { href: "/resources", title: "Guides and templates", description: "Pricing changes, payment schedules, walkthroughs." },
      { href: "/blog", title: "Blog", description: "What's new, and how to use it on a real job." },
      { href: "/compare", title: "Compare", description: "Pace next to Buildertrend, JobTread and others." },
      { href: "/faq", title: "FAQ", description: "Straight answers about links, billing and data." },
      { href: "/resources/change-order-template", title: "Change order template", description: "The fields every change needs." },
      { href: "/resources/quote-checklist", title: "Quote checklist", description: "What to settle before you send it." },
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
  { href: "/faq", label: "FAQ", under: true },
];

export const footerColumns: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/product", label: "Overview" },
      { href: "/product#quotes", label: "Quotes" },
      { href: "/product#voice", label: "Voice quotes" },
      { href: "/product#changes", label: "Change orders" },
      { href: "/product#billing", label: "Final bills" },
      { href: "/product#portal", label: "Client portal" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/resources", label: "All resources" },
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
      { href: "/demo", label: "Book a free demo" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];
