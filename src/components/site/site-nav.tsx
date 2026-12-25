"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { navItems } from "@/content/site";
import { MobileMenu } from "./mobile-menu";
import { NavMenu } from "./nav-menu";

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  /* The masthead is clear until the page moves, so it reads as part of the page and the hero light runs behind it. */
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const update = () => setMoved(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    burger.current?.focus();
  }, []);

  return (
    <header className="mast" data-open={open || undefined} data-clear={(!moved && !open) || undefined}>
      <div className="mast__bar">
        <Link href="/" aria-label="Pace home" className="mast__logo">
          <PaceLogo title="" />
        </Link>
        <nav aria-label="Main" className="mast__links">
          {navItems.map((l) =>
            l.menu ? (
              <NavMenu key={`${l.href}${pathname}`} item={l} />
            ) : (
              <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ),
          )}
        </nav>
        <div className="mast__acts">
          <ThemeToggle className="mast__icon" />
          <Link href="/sign-in" className="mast__in">
            Sign in
          </Link>
          <Link href="/sign-up" className="mast__go">
            Start a project
          </Link>
          <button
            type="button"
            ref={burger}
            className="mast__burger"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <i />
            <i />
          </button>
        </div>
      </div>
      <MobileMenu open={open} onClose={close} />
    </header>
  );
}
