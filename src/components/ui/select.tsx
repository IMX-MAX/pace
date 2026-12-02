"use client";

import { IconCheck, IconSelector } from "@tabler/icons-react";
import { type CSSProperties, type KeyboardEvent, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useFocusInside, usePopover } from "@/lib/use-popover";

export type SelectOption = { value: string; label: string };

type SelectProps = {
  options: SelectOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
};

/** The kit's select: an input-styled trigger and a frosted listbox, in place of the native dropdown. */
export function Select({ options, name, value, defaultValue, onChange, className = "", style, disabled, ...rest }: SelectProps) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const [width, setWidth] = useState(200);
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(width);
  const id = useId();
  const selected = options.find((o) => o.value === current) ?? options[0];
  useFocusInside(menu, open, '[aria-selected="true"]');

  function toggle(next = !open) {
    if (next && trigger.current) setWidth(Math.max(trigger.current.offsetWidth, 160));
    setOpen(next);
  }

  function pick(v: string) {
    setInner(v);
    onChange?.(v);
    setOpen(false);
    trigger.current?.focus();
  }

  function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? []);
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => (e.preventDefault(), items[(i + items.length) % items.length]?.focus());
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = e.key.toLowerCase();
      const starts = (b: HTMLButtonElement) => b.textContent?.trim().toLowerCase().startsWith(k);
      const after = items.findIndex((b, i) => i > at && starts(b));
      const match = after >= 0 ? after : items.findIndex(starts);
      if (match >= 0) go(match);
    }
  }

  return (
    <div className={`select ${className}`} style={style}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={trigger}
        type="button"
        className="input select__btn"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={rest["aria-label"]}
        disabled={disabled}
        onClick={() => toggle()}
        onKeyDown={(e) => ["ArrowDown", "ArrowUp"].includes(e.key) && (e.preventDefault(), toggle(true))}
      >
        <span className="truncate">{selected?.label}</span>
        <IconSelector className="ti select__chev" size={14} aria-hidden />
      </button>
      {mounted &&
        createPortal(
          <div ref={menu} id={id} className="menu select__menu" role="listbox" aria-label={rest["aria-label"]} style={{ ...pos, width }} data-open={open ? "" : undefined} onKeyDown={onMenuKey}>
            {options.map((o) => (
              <button key={o.value} type="button" role="option" aria-selected={o.value === current} className="menu__item" tabIndex={-1} onClick={() => pick(o.value)}>
                <span className="truncate">{o.label}</span>
                {o.value === current && <IconCheck className="ti select__check" size={14} aria-hidden />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
