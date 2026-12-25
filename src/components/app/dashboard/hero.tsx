"use client";

import Link from "next/link";
import { DitherScene } from "@/components/art/dither-scene";
import { openSearch } from "@/components/app/command-palette";
import { IconCalendar, IconFileDollar, IconPlus, IconSearch, IconUsers } from "@/lib/icons";

const QUICK = [
  { href: "/app/quotes", label: "Quotes", icon: IconFileDollar },
  { href: "/app/schedule", label: "Schedule", icon: IconCalendar },
  { href: "/app/clients", label: "Clients", icon: IconUsers },
] as const;

/** Greeting, then one box to start from: search on top, the usual next steps along its foot. */
export function DashHero({ greeting, summary }: { greeting: string; summary: string }) {
  return (
    <header className="dash-hero rise">
      <DitherScene scene="valley" clear={[0.5, 0.5, 0.4, 0.62]} />
      <div>
        <h1 className="t-greeting" style={{ margin: 0 }}>{greeting}</h1>
        <p className="dash-hero__sub">{summary}</p>
      </div>
      <div className="starter">
        <button type="button" className="starter__search" onClick={openSearch}>
          <IconSearch className="ti" size={18} aria-hidden />
          <span>Search jobs, clients, quotes and changes…</span>
          <kbd className="kbd">Ctrl K</kbd>
        </button>
        <nav className="starter__foot" aria-label="Quick actions">
          {QUICK.map(({ href, label, icon: I }) => (
            <Link key={href} href={href}>
              <I className="ti" size={16} aria-hidden />
              {label}
            </Link>
          ))}
          <Link href="/app/projects/new" className="starter__go">
            <IconPlus className="ti" size={16} aria-hidden />
            New job
          </Link>
        </nav>
      </div>
    </header>
  );
}
