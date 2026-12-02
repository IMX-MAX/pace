"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBuildingWarehouse, IconReceipt, IconLink, IconPalette, IconSettings, IconUserCircle, IconUsers } from "@/lib/icons";

const SECTIONS = [
  { href: "company", label: "Company", icon: IconBuildingWarehouse },
  { href: "branding", label: "Branding", icon: IconPalette },
  { href: "client-link", label: "Client link", icon: IconLink },
  { href: "preferences", label: "Preferences", icon: IconSettings },
  { href: "team", label: "Team", icon: IconUsers },
  { href: "billing", label: "Billing", icon: IconReceipt },
  { href: "account", label: "Account", icon: IconUserCircle },
] as const;

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav className="settings-nav" aria-label="Settings">
      {SECTIONS.map(({ href, label, icon: Icon }) => {
        const on = path === `/app/settings/${href}`;
        return (
          <Link key={href} href={`/app/settings/${href}`} className="settings-nav__item" aria-current={on ? "page" : undefined}>
            <Icon className="ti" size={16} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
