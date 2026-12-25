"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBuildingWarehouse, IconChevronRight, IconReceipt, IconLink, IconPalette, IconSettings, IconUserCircle, IconUsers } from "@/lib/icons";

const GROUPS = [
  {
    title: "Workspace",
    items: [
      { href: "company", label: "Company", icon: IconBuildingWarehouse },
      { href: "branding", label: "Branding", icon: IconPalette },
      { href: "client-link", label: "Client link", icon: IconLink },
      { href: "preferences", label: "Preferences", icon: IconSettings },
    ],
  },
  {
    title: "People and plan",
    items: [
      { href: "team", label: "Team", icon: IconUsers },
      { href: "billing", label: "Billing", icon: IconReceipt },
    ],
  },
  { title: "Personal", items: [{ href: "account", label: "Account", icon: IconUserCircle }] },
] as const;

const useIsOn = () => {
  const path = usePathname();
  return (href: string) => path === `/app/settings/${href}`;
};

export function SettingsNav() {
  const isOn = useIsOn();
  return (
    <nav className="settings-nav" aria-label="Settings">
      {GROUPS.map((g) => (
        <div key={g.title} className="settings-nav__group" role="group" aria-label={g.title}>
          <span className="sgroup-label" aria-hidden>{g.title}</span>
          {g.items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={`/app/settings/${href}`} className="settings-nav__item" aria-current={isOn(href) ? "page" : undefined}>
              <Icon className="ti" size={16} aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

/** Where you are, in the top bar. */
export function SettingsCrumb() {
  const isOn = useIsOn();
  const here = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i }))).find((i) => isOn(i.href));
  return (
    <span className="tpill crumb">
      <span className="muted">Settings</span>
      {here && (
        <>
          <IconChevronRight className="ti" size={14} aria-hidden />
          {here.label}
        </>
      )}
    </span>
  );
}
