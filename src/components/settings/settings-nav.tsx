"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { IconBuildingWarehouse, IconReceipt, IconLink, IconPalette, IconSettings, IconUserCircle, IconUsers } from "@/lib/icons";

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
      { href: "billing", label: "Billing and usage", icon: IconReceipt },
    ],
  },
  { title: "Personal", items: [{ href: "account", label: "Account", icon: IconUserCircle }] },
] as const;

const useIsOn = () => {
  const path = usePathname();
  return (href: string) => path === `/app/settings/${href}` || path.startsWith(`/app/settings/${href}/`);
};

export function SettingsNav() {
  const isOn = useIsOn();
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  // One highlight that slides to the open page. Until it has been placed, the item draws its own.
  useLayoutEffect(() => {
    const el = nav.current!;
    const place = () => {
      const on = el.querySelector<HTMLElement>("[aria-current]");
      const mark = thumb.current!;
      mark.hidden = !on?.offsetWidth;
      if (!on?.offsetWidth) return;
      mark.style.translate = `${on.offsetLeft}px ${on.offsetTop}px`;
      mark.style.width = `${on.offsetWidth}px`;
      mark.style.height = `${on.offsetHeight}px`;
      // On a phone the pages are a row of tabs, so bring the open one into view.
      on.scrollIntoView({ block: "nearest", inline: "center" });
    };
    place();
    const raf = requestAnimationFrame(() => (el.dataset.ready = ""));
    const size = new ResizeObserver(place);
    size.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
    };
  }, [path]);
  return (
    <nav ref={nav} className="settings-nav" aria-label="Settings">
      <h1>Settings</h1>
      <span ref={thumb} className="settings-nav__thumb" aria-hidden hidden />
      {GROUPS.map((g) => (
        <div key={g.title} className="settings-nav__group" role="group" aria-label={g.title}>
          <span className="sgroup-label" aria-hidden>{g.title}</span>
          {g.items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={`/app/settings/${href}`} className="settings-nav__item" aria-current={isOn(href) ? "page" : undefined}>
              <span className="settings-nav__icon"><Icon className="ti" size={16} aria-hidden /></span>
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
