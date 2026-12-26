"use client";

import { Fragment } from "react";
import { createPortal } from "react-dom";
import { type Icon, IconCheck } from "@/lib/icons";
import { useFocusInside, usePopover } from "@/lib/use-popover";

export type ToolItem = { key: string; label: string; on: boolean; icon?: Icon; hint?: string; disabled?: boolean; onPick: () => void };
type ToolMenuProps = { icon: Icon; label: string; active?: number; groups: { title?: string; items: ToolItem[] }[]; /** One choice closes the menu; otherwise tick as many as you like. */ single?: boolean; onClear?: () => void };

/** A toolbar button with a checklist that stays open while you tick things. */
export function ToolMenu({ icon: I, label, active = 0, groups, single = false, onClear }: ToolMenuProps) {
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(228);
  useFocusInside(menu, open, ".menu__item:not(:disabled)");
  function onKey(e: React.KeyboardEvent) {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const items = [...(menu.current?.querySelectorAll<HTMLElement>(".menu__item:not(:disabled)") ?? [])];
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  }
  return (
    <>
      <button ref={trigger} type="button" className="tool" aria-haspopup="menu" aria-expanded={open} aria-label={active ? `${label}, ${active} on` : label} data-on={active ? "" : undefined} onClick={() => setOpen(!open)}>
        <I className="ti" size={16} aria-hidden />
        <span>{label}</span>
        {active > 0 && <b className="num">{active}</b>}
      </button>
      {mounted &&
        createPortal(
          <div ref={menu} className="menu tool-menu" role="menu" aria-label={label} style={pos} data-open={open ? "" : undefined} inert={!open} onKeyDown={onKey}>
            {groups.map((g, i) => (
              <Fragment key={g.title ?? i}>
                {i > 0 && <div className="menu__sep" />}
                {g.title && <div className="menu__label">{g.title}</div>}
                {g.items.map((it) => (
                  <button key={it.key} type="button" role={single ? "menuitemradio" : "menuitemcheckbox"} aria-checked={it.on} disabled={it.disabled} className="menu__item" onClick={() => (it.onPick(), single && setOpen(false))}>
                    {it.icon && <it.icon className="ti" size={16} aria-hidden />}
                    <span className="truncate">{it.label}</span>
                    {it.hint && <span className="tool-menu__hint">{it.hint}</span>}
                    <IconCheck className="ti tool-menu__tick" size={15} aria-hidden />
                  </button>
                ))}
              </Fragment>
            ))}
            {onClear && active > 0 && (
              <>
                <div className="menu__sep" />
                <button type="button" role="menuitem" className="menu__item" onClick={() => (onClear(), setOpen(false))}>Clear</button>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
