"use client";

import { IconFileDollar, IconLayoutDashboard, IconPlus, IconSettings, IconTimeline } from "@/lib/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openQuickAdd } from "./quick-add";
import { type BellItem, NotificationBell } from "./notification-bell";

const TABS = [
  { href: "/app", label: "Home", icon: IconLayoutDashboard },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollar },
  { href: "/app/schedule", label: "Schedule", icon: IconTimeline },
  { href: "/app/settings", label: "Settings", icon: IconSettings },
];

/** Phone navigation: the sidebar is hidden under 860px, so its links and the bell live in a bottom bar. */
export function MobileNav({ bell }: { bell: { items: BellItem[]; unread: number } }) {
  const path = usePathname();
  const tab = ({ href, label, icon: Icon }: (typeof TABS)[number]) => (
    <Link key={href} href={href} className="mobile-nav__tab" aria-current={(href === "/app" ? path === "/app" : path.startsWith(href)) ? "page" : undefined}>
      <Icon className="ti" size={20} aria-hidden />
      <span>{label}</span>
    </Link>
  );
  return (
    <nav className="mobile-nav" aria-label="App">
      {TABS.slice(0, 2).map(tab)}
      <button type="button" className="mobile-nav__tab" data-primary="" onClick={openQuickAdd}>
        <IconPlus className="ti" size={20} aria-hidden />
        <span>Add</span>
      </button>
      {TABS.slice(2).map(tab)}
      <div className="mobile-nav__tab mobile-nav__bell">
        <NotificationBell items={bell.items} unread={bell.unread} />
        <span>Alerts</span>
      </div>
    </nav>
  );
}
