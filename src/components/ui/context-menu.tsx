"use client";

import { useRouter } from "next/navigation";
import { createContext, createElement, type ReactNode, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Icon } from "@/lib/icons";

export type MenuAction = {
  label: string;
  icon?: Icon;
  onSelect?: () => unknown;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  hint?: string;
};
export type MenuEntry = MenuAction | "sep" | { group: string };

type Open = { x: number; y: number; items: MenuEntry[] } | null;
const Ctx = createContext<(e: { clientX: number; clientY: number }, items: MenuEntry[]) => void>(() => {});
const noop = () => () => {};

/** One context menu for the whole app, opened by `useContextMenu()` or `<ContextTarget>`. */
export function ContextMenuProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Open>(null);
  const [shown, setShown] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  const open = useCallback((e: { clientX: number; clientY: number }, items: MenuEntry[]) => {
    restore.current = document.activeElement as HTMLElement | null;
    setState({ x: e.clientX, y: e.clientY, items });
    setShown(true);
  }, []);
  const close = useCallback((refocus = true) => {
    setShown(false);
    if (refocus) restore.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!shown) return;
    const el = menu.current;
    if (el && state) {
      const r = el.getBoundingClientRect();
      el.style.left = `${Math.max(8, Math.min(state.x, innerWidth - r.width - 8))}px`;
      el.style.top = `${Math.max(8, Math.min(state.y, innerHeight - r.height - 8))}px`;
      el.style.transformOrigin = `${state.x > innerWidth - r.width - 8 ? "right" : "left"} ${state.y > innerHeight - r.height - 8 ? "bottom" : "top"}`;
    }
    const raf = requestAnimationFrame(() => el?.querySelector<HTMLElement>(".menu__item:not(:disabled)")?.focus());
    const onDown = (e: PointerEvent) => !el?.contains(e.target as Node) && close(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return e.preventDefault(), close();
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      const items = [...(el?.querySelectorAll<HTMLElement>(".menu__item:not(:disabled)") ?? [])];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    };
    const onScroll = (e: Event) => !(e.target instanceof Node && el?.contains(e.target)) && close(false);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onScroll);
    window.addEventListener("blur", onScroll);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("blur", onScroll);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [shown, state, close]);

  function run(a: MenuAction) {
    close(false);
    if (a.href) router.push(a.href);
    void a.onSelect?.();
  }

  return (
    <Ctx.Provider value={open}>
      {children}
      {mounted &&
        createPortal(
          <div ref={menu} className="menu ctx-menu" role="menu" data-open={shown ? "" : undefined} onContextMenu={(e) => e.preventDefault()} inert={!shown}>
            {state?.items.map((item, i) =>
              item === "sep" ? (
                <div key={i} className="menu__sep" role="separator" />
              ) : "group" in item ? (
                <div key={i} className="menu__label">{item.group}</div>
              ) : (
                <button key={i} type="button" role="menuitem" className={`menu__item${item.danger ? " menu__item--danger" : ""}`} disabled={item.disabled} onClick={() => run(item)}>
                  {item.icon && createElement(item.icon, { className: "ti", size: 16, "aria-hidden": true })}
                  <span>{item.label}</span>
                  {item.hint && <span className="ctx-menu__hint">{item.hint}</span>}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

export const useContextMenu = () => useContext(Ctx);

/**
 * Wraps an element so right-click, the Menu key and Shift+F10 open its actions.
 * `items` is a function so it can read the latest selection when the menu opens.
 */
export function ContextTarget({ items, children, className, as = "div" }: { items: () => MenuEntry[]; children: ReactNode; className?: string; as?: "div" | "li" | "tr" | "figure" | "span" }) {
  const open = useContextMenu();
  return createElement(
    as,
    {
      className,
      "data-ctx": "",
      onContextMenu: (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest("input, textarea, [contenteditable=true]")) return;
        e.preventDefault();
        e.stopPropagation();
        open(e, items());
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
        e.preventDefault();
        e.stopPropagation();
        const r = (e.target as HTMLElement).getBoundingClientRect();
        open({ clientX: r.left + 12, clientY: r.bottom + 4 }, items());
      },
    },
    children,
  );
}
