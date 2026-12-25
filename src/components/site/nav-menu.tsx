"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import type { NavItem } from "@/content/site";
import { IconChevronDown } from "@/lib/icons";

/** A masthead item with a panel. Opens on hover for a mouse, on click or Enter for everyone. */
export function NavMenu({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const leaving = useRef(0);
  const id = `menu-${item.label.toLowerCase()}`;

  const hover = (next: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(leaving.current);
    // A short grace period, so a diagonal move toward the panel doesn't close it.
    if (next) setOpen(true);
    else leaving.current = window.setTimeout(() => setOpen(false), 140);
  };

  return (
    <div
      className="mast__item"
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          // A mouse has already opened it by hovering, so its click shouldn't close it again.
          const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
          setOpen(mouse || !open);
        }}
      >
        {item.label}
        <IconChevronDown className="ti" size={14} aria-hidden />
      </button>
      <div id={id} className="mast__panel" data-open={open || undefined} inert={!open}>
        <ul>
          {item.menu?.map((m) => (
            <li key={m.href}>
              <Link href={m.href} onClick={() => setOpen(false)}>
                <b>{m.title}</b>
                <span>{m.description}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={item.href} className="mast__scene" onClick={() => setOpen(false)}>
          {open && <DitherScene scene={item.label === "Product" ? "site" : "valley"} />}
          <b>{item.label === "Product" ? "See the whole product" : "Browse everything"}</b>
        </Link>
      </div>
    </div>
  );
}
