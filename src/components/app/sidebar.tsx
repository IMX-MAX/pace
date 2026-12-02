"use client";

import {
  IconCalendarFilled,
  IconFileDollarFilled,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconLogout,
  IconPlus,
  IconSettings,
  IconUsers,
} from "@/lib/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { StoredIcon } from "@/components/ui/stored-icon";
import { type BellItem, NotificationBell } from "./notification-bell";

export type SidebarJob = { id: string; label: string; waiting: boolean };

type SidebarProps = { orgName: string; userName: string; jobs: SidebarJob[]; openQuotes: number; logo: string | null; bell: { items: BellItem[]; unread: number }; icons: Record<string, string | null> };

const NAV = [
  { href: "/app", label: "Dashboard", icon: IconLayoutDashboardFilled, exact: true },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollarFilled },
  { href: "/app/schedule", label: "Schedule", icon: IconCalendarFilled },
  { href: "/app/clients", label: "Clients", icon: IconUsers },
  { href: "/app/settings", label: "Settings", icon: IconSettings },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function Sidebar({ orgName, userName, jobs, openQuotes, logo, bell, icons }: SidebarProps) {
  const path = usePathname();
  const on = (href: string, exact = false) => (exact ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        <Link href="/app" className="pace-lockup" aria-label={`${orgName} dashboard`}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={orgName} className="org-logo" />
          ) : (
            <PaceLogo />
          )}
        </Link>
        <span className="spacer" />
        <NotificationBell items={bell.items} unread={bell.unread} />
      </div>
      <Link className="squish hide-collapsed" href="/app/projects/new" style={{ textDecoration: "none" }}>
        <IconPlus className="ti" size={16} aria-hidden />
        New job
      </Link>
      <nav className="sidebar__scroll" aria-label="Back office">
        {NAV.map(({ href, label, icon: Icon, exact }) => (
          <Link key={href} className="srow" href={href} aria-current={on(href, exact) ? "page" : undefined}>
            <Icon className="ti" size={16} aria-hidden />
            <span className="srow__label">{label}</span>
            {href === "/app/quotes" && openQuotes > 0 && <span className="srow__meta">{openQuotes}</span>}
          </Link>
        ))}
        {jobs.length > 0 && <div className="sgroup-label">Jobs</div>}
        {jobs.map((j) => (
          <Link key={j.id} className="srow" href={`/app/projects/${j.id}`} aria-current={on(`/app/projects/${j.id}`) ? "page" : undefined}>
            <StoredIcon name={icons[j.id]} fallback={IconHomeFilled} />
            <span className="srow__label">{j.label}</span>
            {j.waiting && <span className="srow__dot srow__dot--wait" role="img" aria-label="Waiting on client" />}
          </Link>
        ))}
      </nav>
      <div className="sidebar__foot">
        <div className="side-user">
          <span className="avatar">{initials(userName)}</span>
          <div className="hide-collapsed" style={{ flex: 1, minWidth: 0 }}>
            <b className="truncate">{userName}</b>
            <span className="truncate">{orgName}</span>
          </div>
          <ThemeToggle className="icon-btn hide-collapsed" />
          <form action={signOut}>
            <button type="submit" className="icon-btn hide-collapsed" aria-label="Sign out" data-tip="Sign out">
              <IconLogout className="ti" size={16} aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
