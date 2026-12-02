"use client";

import {
  IconCalendarFilled,
  IconFileDollarFilled,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconLogout,
  IconPlus,
  IconUsers,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export type SidebarJob = { id: string; label: string; waiting: boolean };

type SidebarProps = { orgName: string; userName: string; jobs: SidebarJob[]; openQuotes: number };

const NAV = [
  { href: "/app", label: "Dashboard", icon: IconLayoutDashboardFilled, exact: true },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollarFilled },
  { href: "/app/schedule", label: "Schedule", icon: IconCalendarFilled },
  { href: "/app/clients", label: "Clients", icon: IconUsers },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function Sidebar({ orgName, userName, jobs, openQuotes }: SidebarProps) {
  const path = usePathname();
  const on = (href: string, exact = false) => (exact ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        <Link href="/app" className="pace-lockup" aria-label="Pace dashboard">
          <PaceLogo />
        </Link>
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
            <IconHomeFilled className="ti" size={16} aria-hidden />
            <span className="srow__label">{j.label}</span>
            {j.waiting && <span className="srow__dot srow__dot--wait" title="Waiting on client" />}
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
            <button type="submit" className="icon-btn hide-collapsed" aria-label="Sign out" title="Sign out">
              <IconLogout className="ti" size={16} aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
