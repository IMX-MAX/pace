import {
  IconBookFilled,
  IconChecklist,
  IconClipboardListFilled,
  IconDeviceMobileFilled,
  IconFileDollarFilled,
  IconFileInvoiceFilled,
  IconHelpCircleFilled,
  IconLockFilled,
  IconMessageCircleFilled,
  IconPhotoFilled,
  IconTemplate,
  type Icon,
} from "@tabler/icons-react";

export type NavLink = { href: string; title: string; description: string; icon: Icon };

export const productLinks: NavLink[] = [
  { href: "/product#quotes", title: "Quotes", description: "Itemized, sectioned and approved from a phone.", icon: IconFileDollarFilled },
  { href: "/product#progress", title: "Progress + photos", description: "Phases, schedule and photos clients can see.", icon: IconPhotoFilled },
  { href: "/product#changes", title: "Change orders", description: "Work, price and schedule effect, one tap to approve.", icon: IconClipboardListFilled },
  { href: "/product#billing", title: "Final bills", description: "Every line traced to the quote or a change.", icon: IconFileInvoiceFilled },
  { href: "/product#portal", title: "Client portal", description: "One private link. No account, ever.", icon: IconDeviceMobileFilled },
  { href: "/product#costs", title: "Private job costs", description: "Receipts, notes and margin, only for you.", icon: IconLockFilled },
];

export const resourceLinks: NavLink[] = [
  { href: "/resources#guides", title: "Guides", description: "Pricing, change orders and client communication.", icon: IconBookFilled },
  { href: "/resources#templates", title: "Templates", description: "Change order and quote templates you can copy.", icon: IconTemplate },
  { href: "/resources#checklists", title: "Checklists", description: "Walkthroughs, handovers and quote reviews.", icon: IconChecklist },
  { href: "/faq", title: "FAQ", description: "Answers about clients, billing and data.", icon: IconHelpCircleFilled },
  { href: "/demo", title: "Book a demo", description: "A 20-minute walkthrough with your own job.", icon: IconMessageCircleFilled },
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
      { href: "/resources/change-order-template", label: "Change order template" },
      { href: "/resources/quote-checklist", label: "Quote checklist" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/demo", label: "Book a demo" },
      { href: "/sign-in", label: "Sign in" },
    ],
  },
];
