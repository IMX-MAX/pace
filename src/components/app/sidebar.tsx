"use client";

import { openQuickAdd } from "./quick-add";
import {
  IconCalendarFilled,
  IconClockFilled,
  IconFileDollarFilled,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconCamera, IconPlus,
  IconUsers,
} from "@/lib/icons";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ContextTarget } from "@/components/ui/context-menu";
import type { ProjectStatus } from "@/content/project-status";
import { DEFAULT_TAB, PROJECT_TABS, type ProjectTab } from "@/content/project-tabs";
import { SearchButton } from "./command-palette";
import { useJobMenu } from "./job-menu";
import { ProfileMenu } from "./profile-menu";
import { StoredIcon } from "@/components/ui/stored-icon";
import { type BellItem, NotificationBell } from "./notification-bell";

export type SidebarJob = { id: string; label: string; name: string; waiting: boolean; status: ProjectStatus; token: string };

type SidebarProps = { orgName: string; userName: string; email: string; jobs: SidebarJob[]; openQuotes: number; logo: string | null; bell: { items: BellItem[]; unread: number }; icons: Record<string, string | null>; colors: Record<string, string | null>; hideTabs: ProjectTab[]; working: number; clock: boolean };

const NAV = [
  { href: "/app", label: "Dashboard", icon: IconLayoutDashboardFilled, exact: true },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollarFilled },
  { href: "/app/schedule", label: "Schedule", icon: IconCalendarFilled },
  { href: "/app/hours", label: "Hours", icon: IconClockFilled },
  { href: "/app/clients", label: "Clients", icon: IconUsers },
];

export function Sidebar({ orgName, userName, email, jobs, openQuotes, logo, bell, icons, colors, hideTabs, working, clock }: SidebarProps) {
  const path = usePathname();
  const jobMenu = useJobMenu();
  const on = (href: string, exact = false) => (exact ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        <Link href="/app" className="pace-lockup" aria-label={`${orgName} dashboard`}>
          {logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt={orgName} className="org-logo logo--light" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${logo}&mode=dark`} alt="" className="org-logo logo--dark" />
            </>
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
      <button type="button" className="btn btn--outline sidebar__add hide-collapsed" onClick={openQuickAdd}>
        <IconCamera className="ti" size={16} aria-hidden />
        Add to a job
      </button>
      <SearchButton />
      <nav className="sidebar__scroll" aria-label="Back office">
        {NAV.filter((n) => clock || n.href !== "/app/hours").map(({ href, label, icon: Icon, exact }) => (
          <Link key={href} className="srow" href={href} aria-current={on(href, exact) ? "page" : undefined}>
            <Icon className="ti" size={16} aria-hidden />
            <span className="srow__label">{label}</span>
            {href === "/app/quotes" && openQuotes > 0 && <span className="srow__meta">{openQuotes}</span>}
            {href === "/app/hours" && working > 0 && <span className="srow__meta srow__live"><i aria-hidden />{working}<span className="sr-only"> on the clock</span></span>}
          </Link>
        ))}
        {jobs.length > 0 && <div className="sgroup-label">Jobs</div>}
        {jobs.map((j) => (
          <ContextTarget key={j.id} as="span" className="srow-wrap" items={() => jobMenu(j)}>
            <Link className="srow" href={`/app/projects/${j.id}`} aria-current={on(`/app/projects/${j.id}`) ? "page" : undefined}>
              <span className="srow__icon" data-color={colors[j.id] ?? undefined}><StoredIcon name={icons[j.id]} fallback={IconHomeFilled} /></span>
              <span className="srow__label">{j.label}</span>
              {j.waiting && <span className="srow__dot srow__dot--wait" role="img" aria-label="Waiting on client" />}
            </Link>
            {path === `/app/projects/${j.id}` && <JobSections id={j.id} hide={hideTabs} />}
          </ContextTarget>
        ))}
      </nav>
      <div className="sidebar__scene" aria-hidden>
        <DitherScene scene="rooftops" />
      </div>
      <div className="sidebar__foot">
        <ProfileMenu userName={userName} orgName={orgName} email={email} />
      </div>
    </aside>
  );
}

/** The open job's sections, hung off its row. */
function JobSections({ id, hide }: { id: string; hide: ProjectTab[] }) {
  const tab = useSearchParams().get("tab") ?? DEFAULT_TAB;
  const list = useRef<HTMLSpanElement>(null);
  // In a long list of jobs, the open one's sections would otherwise start below the fold.
  useEffect(() => {
    // Brings the open job into view without pushing the main links out of it.
    const row = list.current?.previousElementSibling ?? list.current;
    void row?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <span className="branch" ref={list}>
      {PROJECT_TABS.filter((t) => !hide.includes(t.value)).map((t) => (
        <Link key={t.value} href={`/app/projects/${id}?tab=${t.value}`} replace scroll={false} aria-current={t.value === tab ? "true" : undefined}>
          {t.label}
        </Link>
      ))}
    </span>
  );
}
