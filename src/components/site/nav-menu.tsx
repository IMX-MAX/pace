"use client";

import Link from "next/link";
import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import { navItems } from "@/content/site";
import { IconChevronDown } from "@/lib/icons";

const menus = navItems.flatMap((item) => (item.menu ? [{ ...item, menu: item.menu }] : []));
const idOf = (label: string) => `menu-${label.toLowerCase()}`;
const CLOSE_AFTER = 180;

type NavMenusProps = {
  pathname: string;
  /** The masthead turns solid while a menu is open. */
  onOpenChange: (open: boolean) => void;
};

/**
 * The masthead's links and the one panel they share. Moving from one item to the next keeps the panel
 * open: it changes height while the old links slide out one side and the new ones slide in from the other.
 */
export function NavMenus({ pathname, onOpenChange }: NavMenusProps) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  /** Opening from closed shows the links in place. Only a move between items slides them. */
  const [sliding, setSliding] = useState(false);
  /** The drawings start the first time the panel opens. */
  const [used, setUsed] = useState(false);
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const leaving = useRef(0);

  const show = (i: number) => {
    window.clearTimeout(leaving.current);
    setSliding(open);
    setShown(i);
    setOpen(true);
    setUsed(true);
  };
  const close = useCallback(() => {
    window.clearTimeout(leaving.current);
    setOpen(false);
  }, []);
  const closeSoon = () => {
    window.clearTimeout(leaving.current);
    leaving.current = window.setTimeout(close, CLOSE_AFTER);
  };

  useEffect(() => onOpenChange(open), [open, onOpenChange]);
  useEffect(() => () => window.clearTimeout(leaving.current), []);

  useLayoutEffect(() => {
    const layer = layers.current[shown];
    if (!layer || !panel.current) return;
    const fit = () => panel.current?.style.setProperty("--tall", `${layer.offsetHeight}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(layer);
    return () => watch.disconnect();
  }, [shown]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: globalThis.PointerEvent) => !root.current?.contains(e.target as Node) && close();
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, close]);

  const button = (i: number) => root.current?.querySelector<HTMLButtonElement>(`[aria-controls="${idOf(menus[i].label)}"]`);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      close();
      button(shown)?.focus();
    }
  };
  const mouse = (e: PointerEvent, act: () => void) => e.pointerType === "mouse" && act();

  return (
    <nav
      ref={root}
      aria-label="Main"
      className="mast__nav"
      onPointerLeave={(e) => mouse(e, closeSoon)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && close()}
      onKeyDown={onKeyDown}
    >
      <div className="mast__links">
        {navItems.map((item) => {
          const i = menus.findIndex((m) => m.label === item.label);
          const here = pathname === item.href || pathname.startsWith(`${item.href}/`);
          if (i < 0)
            return (
              <Link key={item.href} href={item.href} aria-current={here ? "page" : undefined} onPointerEnter={(e) => mouse(e, closeSoon)} onClick={close}>
                {item.label}
              </Link>
            );
          const on = open && shown === i;
          return (
            <button
              key={item.href}
              type="button"
              aria-expanded={on}
              aria-controls={idOf(item.label)}
              data-here={here || undefined}
              onPointerEnter={(e) => mouse(e, () => show(i))}
              onClick={(e) => {
                // A mouse has already opened it by hovering, so its click shouldn't close it again.
                const byMouse = (e.nativeEvent as globalThis.PointerEvent).pointerType === "mouse";
                if (on && !byMouse) close();
                else show(i);
              }}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown") return;
                e.preventDefault();
                show(i);
                requestAnimationFrame(() => layers.current[i]?.querySelector("a")?.focus());
              }}
            >
              {item.label}
              <IconChevronDown className="ti" size={14} aria-hidden />
            </button>
          );
        })}
      </div>

      <div ref={panel} className="mast__panel" data-open={open || undefined} data-sliding={sliding || undefined} onPointerEnter={(e) => mouse(e, () => window.clearTimeout(leaving.current))}>
        {menus.map(({ label, menu }, i) => (
          <div
            key={label}
            id={idOf(label)}
            ref={(el) => {
              layers.current[i] = el;
            }}
            className="mast__layer"
            data-side={i === shown ? undefined : i < shown ? "before" : "after"}
            inert={!open || i !== shown}
          >
            {menu.groups.map((g) => (
              <div key={g.label} className="mast__group">
                <p className="mono">{g.label}</p>
                <ul>
                  {g.links.map(({ href, title, description, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} onClick={close}>
                        <Icon className="ti" size={19} aria-hidden />
                        <b>{title}</b>
                        <span>{description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <Link href={menu.card.href} className="mast__card" onClick={close}>
              <span className="mast__scene">{used && <DitherScene scene={menu.card.scene} />}</span>
              <b>{menu.card.title}</b>
              <span>{menu.card.description}</span>
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}
