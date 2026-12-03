"use client";

import { createElement, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type IconTarget, setRecordIcon } from "@/app/actions/icons";
import { iconLabel, PICKABLE_ICONS } from "@/content/icons";
import { IconSearch, type Icon } from "@/lib/icons";
import { usePopover } from "@/lib/use-popover";
import { loadTabler, useIcon } from "./stored-icon";

type IconPickerProps = {
  name?: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (key: string) => void;
  label?: string;
};

const MAX_SHOWN = 240;

/** A button showing the chosen icon that opens a searchable grid: the kit's picks, then every Tabler icon. */
export function IconPicker({ name, defaultValue, value, onChange, label = "Icon" }: IconPickerProps) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(300);
  const [query, setQuery] = useState("");
  const [all, setAll] = useState<[string, Icon][] | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const id = useId();
  const Shown = useIcon(current);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    loadTabler().then((m) => {
      if (!alive) return;
      setAll(Object.entries(m).filter(([k]) => /^Icon[A-Z]/.test(k) && !k.endsWith("Filled")).map(([k, I]) => [`tabler:${k.slice(4)}`, I]));
    });
    const raf = requestAnimationFrame(() => search.current?.focus());
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const kit = Object.entries(PICKABLE_ICONS).filter(([k]) => !q || iconLabel(k).includes(q));
    const rest = (all ?? []).filter(([k]) => !q || iconLabel(k).includes(q));
    return { kit, rest: rest.slice(0, MAX_SHOWN), more: Math.max(0, rest.length - MAX_SHOWN) };
  }, [all, query]);

  function pick(key: string) {
    setInner(key);
    onChange?.(key);
    setOpen(false);
    trigger.current?.focus();
  }

  const opt = ([key, I]: [string, Icon]) => (
    <button key={key} type="button" role="option" aria-selected={key === current} className="icon-pick__opt" aria-label={iconLabel(key)} onClick={() => pick(key)}>
      {createElement(I, { className: "ti", size: 18, "aria-hidden": true })}
    </button>
  );

  return (
    <div className="icon-pick">
      {name && <input type="hidden" name={name} value={current} />}
      <button ref={trigger} type="button" className="icon-pick__btn" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {createElement(Shown, { className: "ti", size: 18, "aria-hidden": true })}
      </button>
      {mounted &&
        createPortal(
          <div ref={menu} id={id} className="menu icon-pick__menu" style={pos} data-open={open ? "" : undefined}>
            <label className="icon-pick__search">
              <IconSearch className="ti" size={14} aria-hidden />
              <input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search icons" aria-label="Search icons" />
            </label>
            <div className="icon-pick__scroll" role="listbox" aria-label={label}>
              {results.kit.length > 0 && <div className="icon-pick__group">Suggested</div>}
              <div className="icon-pick__grid">{results.kit.map(opt)}</div>
              <div className="icon-pick__group">{all ? "All icons" : "Loading icons…"}</div>
              <div className="icon-pick__grid">{results.rest.map(opt)}</div>
              {results.more > 0 && <div className="icon-pick__more">{results.more} more. Keep typing to narrow it down.</div>}
              {all && !results.kit.length && !results.rest.length && <div className="icon-pick__more">No icons match “{query}”.</div>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** An icon picker that saves straight to a record. */
export function RecordIconPicker({ kind, id, value, label }: { kind: IconTarget; id: string; value: string | null; label?: string }) {
  const [current, setCurrent] = useState(value ?? "");
  return (
    <IconPicker
      value={current}
      label={label}
      onChange={(key) => {
        setCurrent(key);
        void setRecordIcon(kind, id, key);
      }}
    />
  );
}
