import type { SceneName } from "@/components/art/scenes";
import {
  IconArrowsExchange,
  IconBookFilled,
  IconClipboardListFilled,
  IconDeviceMobileFilled,
  IconFileDollarFilled,
  IconFileInvoiceFilled,
  IconHelpCircleFilled,
  IconListCheck,
  IconLockFilled,
  IconPencil,
  IconMicrophone,
  IconPhotoFilled,
  type Icon,
} from "@/lib/icons";

export const productLinks: MenuLink[] = [
  { href: "/product#quotes", title: "Quotes", description: "Priced line by line, approved from a phone.", icon: IconFileDollarFilled },
  { href: "/product#voice", title: "Quotes by voice", description: "Say the work out loud. Pace writes it up.", icon: IconMicrophone },
  { href: "/product#changes", title: "Change orders", description: "Price and extra days, signed on a phone.", icon: IconClipboardListFilled },
  { href: "/product#progress", title: "Progress + photos", description: "Dates and photos your client can see.", icon: IconPhotoFilled },
  { href: "/product#billing", title: "Invoices + final bills", description: "Bill as you go. Nothing on the last bill is a surprise.", icon: IconFileInvoiceFilled },
  { href: "/product#portal", title: "Client link", description: "One private page. Nothing for them to sign up for.", icon: IconDeviceMobileFilled },
  { href: "/product#costs", title: "Private job costs", description: "Budgets, receipts and profit. Only you see them.", icon: IconLockFilled },
];

export type MenuLink = { href: string; title: string; description: string; icon: Icon };
export type Menu = {
  groups: { label: string; links: MenuLink[] }[];
  /** The picture on the right. */
  card: { href: string; title: string; description: string; scene: SceneName };
};
export type NavItem = { href: string; label: string; menu?: Menu };

const product = (...ids: string[]) => ids.map((id) => productLinks.find((l) => l.href === `/product#${id}`)!);

/** The masthead. An item with a menu opens the shared panel under the bar. */
export const navItems: NavItem[] = [
  {
    href: "/product",
    label: "Product",
    menu: {
      groups: [
        { label: "Win the job", links: product("quotes", "voice", "changes", "portal") },
        { label: "Run the job", links: product("progress", "billing", "costs") },
      ],
      card: { href: "/product", title: "See the whole product", description: "Everything it does, with parts you can try.", scene: "site" },
    },
  },
  {
    href: "/guides",
    label: "Resources",
    menu: {
      groups: [
        {
          label: "Learn",
          links: [
            { href: "/guides", title: "Guides", description: "Pricing extras, getting paid, wrapping up.", icon: IconBookFilled },
            { href: "/blog", title: "Blog", description: "What's new, and how to use it on a real job.", icon: IconPencil },
            { href: "/faq", title: "Common questions", description: "What contractors ask before they start.", icon: IconHelpCircleFilled },
            { href: "/compare", title: "Compare", description: "Pace next to Buildertrend, JobTread and others.", icon: IconArrowsExchange },
          ],
        },
        {
          label: "Free to copy",
          links: [
            { href: "/guides/change-order-template", title: "Change order template", description: "What to write down for every change.", icon: IconClipboardListFilled },
            { href: "/guides/deposit-and-payment-schedule-template", title: "Payment schedule", description: "Get paid as the work gets done.", icon: IconFileDollarFilled },
            { href: "/guides/quote-checklist", title: "Quote checklist", description: "Eighteen things to check before you send it.", icon: IconListCheck },
          ],
        },
      ],
      card: { href: "/demo", title: "Book a free demo", description: "Twenty minutes, using one of your own jobs.", scene: "valley" },
    },
  },
  { href: "/pricing", label: "Pricing" },
];

/** The phone menu lists pages, not panels. */
export const navLinks: { href: string; label: string; under?: boolean }[] = [
  { href: "/product", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/guides", label: "Guides" },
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
      { href: "/product#progress", label: "Progress and photos" },
      { href: "/product#billing", label: "Final bills" },
      { href: "/product#portal", label: "Client link" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/guides", label: "All guides" },
      { href: "/blog", label: "Blog" },
      { href: "/guides/change-order-template", label: "Change order template" },
      { href: "/guides/quote-checklist", label: "Quote checklist" },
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
