"use client";

import { IconFileDollar, IconLayoutDashboard, IconPlus, IconSettings, IconTimeline } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type BellItem, NotificationBell } from "./notification-bell";

const TABS = [
  { href: "/app", label: "Home", icon: IconLayoutDashboard },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollar },
  { href: "/app/projects/new", label: "New job", icon: IconPlus },
  { href: "/app/schedule", label: "Schedule", icon: IconTimeline },
  { href: "/app/settings", label: "Settings", icon: IconSettings },
];

/** Phone navigation: the sidebar is hidden under 860px, so its links and the bell live in a bottom bar. */
export function MobileNav({ bell }: { bell: { items: BellItem[]; unread: number } }) {
  const path = usePathname();
  return (
    <nav className="mobile-nav" aria-label="App">
      {TABS.map(({ href, label, icon: Icon }) => {
        const current = href === "/app" ? path === "/app" : path.startsWith(href);
        return (
          <Link key={href} href={href} className="mobile-nav__tab" aria-current={current ? "page" : undefined} data-primary={href.endsWith("/new") ? "" : undefined}>
            <Icon className="ti" size={20} aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
      <div className="mobile-nav__tab mobile-nav__bell">
        <NotificationBell items={bell.items} unread={bell.unread} />
        <span>Alerts</span>
      </div>
    </nav>
  );
}
