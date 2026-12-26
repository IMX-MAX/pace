"use client";

import Link from "next/link";
import { useEffect } from "react";
import { navLinks } from "@/content/site";

export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const wide = window.matchMedia("(min-width: 901px)");
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onClose);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onClose);
      document.documentElement.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <div id="mobile-menu" className="drawer" data-open={open || undefined} inert={!open}>
      <nav aria-label="Mobile">
        {navLinks.map((l) => (
          <Link key={l.href} href={l.href} onClick={onClose} data-under={l.under || undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="drawer__acts">
        <Link href="/sign-up" className="action" onClick={onClose}>
          Start a project
        </Link>
        <Link href="/demo" className="action action--quiet" onClick={onClose}>
          Not sure? Book a free demo
        </Link>
        <Link href="/sign-in" className="action action--quiet" onClick={onClose}>
          Sign in
        </Link>
      </div>
    </div>
  );
}
