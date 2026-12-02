"use client";

import { IconArrowRight, IconChevronDown, IconMenu2, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { productLinks, resourceLinks } from "@/content/site";
import { NavMenuPanel } from "./nav-menu-panel";
import { MobileMenu } from "./mobile-menu";

type MenuId = "product" | "resources";

const plainLinks = [
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const linksRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const section = pathname.startsWith("/product")
    ? "product"
    : pathname.startsWith("/resources")
      ? "resources"
      : pathname;

  const movePill = useCallback((el: HTMLElement | null) => {
    const pill = pillRef.current;
    if (!pill) return;
    if (!el) return pill.classList.remove("on");
    const host = pill.offsetParent?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    pill.style.setProperty("--pl", `${r.left - (host?.left ?? 0)}px`);
    pill.style.setProperty("--pw", `${r.width}px`);
    pill.classList.add("on");
  }, []);

  const restPill = useCallback(() => {
    movePill(linksRef.current?.querySelector<HTMLElement>("[aria-current]") ?? null);
  }, [movePill]);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    restPill();
    document.fonts?.ready.then(restPill);
  }, [pathname, restPill]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 24);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      linksRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${open}"]`)?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!linksRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const hoverOpen = (id: MenuId) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    setOpen(id);
  };
  const scheduleClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  };

  const menuTrigger = (id: MenuId, label: string) => (
    <div className="navitem" onPointerEnter={hoverOpen(id)} onPointerLeave={scheduleClose}>
      <button
        type="button"
        data-menu={id}
        className="navlink"
        aria-expanded={open === id}
        aria-controls={`menu-${id}`}
        aria-current={section === id ? "page" : undefined}
        onClick={() => setOpen((v) => (v === id ? null : id))}
        onPointerOver={(e) => movePill(e.currentTarget)}
      >
        {label}
        <IconChevronDown className="ti navlink__chev" size={14} aria-hidden />
      </button>
      <NavMenuPanel
        id={`menu-${id}`}
        open={open === id}
        links={id === "product" ? productLinks : resourceLinks}
        footer={
          id === "product"
            ? { href: "/product", label: "Take the product tour", note: "Quote to walkthrough in 4 minutes" }
            : { href: "/resources", label: "Browse all resources", note: "Free guides and templates" }
        }
        onNavigate={() => setOpen(null)}
      />
    </div>
  );

  return (
    <header className="lnav" data-scrolled={scrolled || undefined} data-menu-open={open || mobileOpen || undefined}>
      <div className="lnav__bar">
        <Link className="pace-lockup lnav__brand" href="/" aria-label="Pace home">
          <PaceLogo />
        </Link>
        <nav aria-label="Main" className="sitenav">
          <div className="sitenav__links" ref={linksRef} onPointerLeave={restPill}>
            <span className="lnav__pill" ref={pillRef} aria-hidden />
            {menuTrigger("product", "Product")}
            {menuTrigger("resources", "Resources")}
            {plainLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="navlink"
                aria-current={pathname === l.href ? "page" : undefined}
                onPointerOver={(e) => movePill(e.currentTarget)}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
        <div className="lnav__actions">
          <ThemeToggle />
          <span className="lnav__sep" aria-hidden />
          <Link className="lnav__link-btn" href="/sign-in">
            Sign in
          </Link>
          <Link className="squish lnav__cta" href="/demo">
            Book a demo
            <IconArrowRight className="ti" size={16} aria-hidden />
          </Link>
          <button
            type="button"
            className="icon-btn sitenav__burger"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <IconX className="ti" size={18} aria-hidden /> : <IconMenu2 className="ti" size={18} aria-hidden />}
          </button>
        </div>
      </div>
      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}
