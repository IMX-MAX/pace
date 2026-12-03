"use client";

import Link from "next/link";
import { openSearch } from "@/components/app/command-palette";
import { IconCalendar, IconFileDollar, IconPlus, IconSearch, IconUsers } from "@/lib/icons";

const QUICK = [
  { href: "/app/projects/new", label: "New job", icon: IconPlus },
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollar },
  { href: "/app/schedule", label: "Schedule", icon: IconCalendar },
  { href: "/app/clients", label: "Clients", icon: IconUsers },
] as const;

/** Greeting, search and the most common next steps, centered like the kit's workspace home. */
export function DashHero({ greeting, summary }: { greeting: string; summary: string }) {
  return (
    <header className="home-hero dash-hero rise">
      <div>
        <h1 className="t-greeting" style={{ margin: 0 }}>{greeting}</h1>
        <p className="dash-hero__sub">{summary}</p>
      </div>
      <button type="button" className="composer dash-search" onClick={openSearch} aria-label="Search jobs, clients, quotes and changes">
        <IconSearch className="ti" size={16} aria-hidden />
        <span>Search jobs, clients, quotes and changes…</span>
        <kbd className="kbd">Ctrl K</kbd>
      </button>
      <nav className="capsules" aria-label="Quick actions">
        {QUICK.map(({ href, label, icon: I }) => (
          <Link key={href} href={href} className="capsule">
            <I className="ti" size={14} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
