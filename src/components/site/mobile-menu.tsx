"use client";

import Link from "next/link";
import { useEffect } from "react";
import { productLinks, resourceLinks } from "@/content/site";

export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, onClose]);

  const group = (title: string, links: typeof productLinks) => (
    <div className="msheet__group">
      <span className="msheet__label">{title}</span>
      {links.map(({ href, title: t, icon: Icon }) => (
        <Link key={href} href={href} className="msheet__link" onClick={onClose}>
          <Icon className="ti" size={16} aria-hidden />
          {t}
        </Link>
      ))}
    </div>
  );

  return (
    <div id="mobile-menu" className="msheet" data-open={open || undefined} inert={!open}>
      {group("Product", productLinks)}
      {group("Resources", resourceLinks.slice(0, 3))}
      <div className="msheet__group">
        <Link href="/pricing" className="msheet__link msheet__link--big" onClick={onClose}>
          Pricing
        </Link>
        <Link href="/faq" className="msheet__link msheet__link--big" onClick={onClose}>
          FAQ
        </Link>
      </div>
      <div className="msheet__actions">
        <Link href="/sign-in" className="btn btn--outline" onClick={onClose}>
          Sign in
        </Link>
        <Link href="/demo" className="squish" onClick={onClose}>
          Book a demo
        </Link>
      </div>
    </div>
  );
}
