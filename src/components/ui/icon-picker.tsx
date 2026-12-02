"use client";

import { createElement, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { type IconTarget, setRecordIcon } from "@/app/actions/icons";
import { iconFor, PICKABLE_ICONS } from "@/content/icons";
import { useAnchor } from "@/lib/use-anchor";

type IconPickerProps = {
  name?: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (key: string) => void;
  label?: string;
};

const subscribe = () => () => {};

/** A button showing the chosen icon that opens a grid of icons. Posts `name` with the form when given. */
export function IconPicker({ name, defaultValue, value, onChange, label = "Icon" }: IconPickerProps) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pos = useAnchor(btn, open, 196);
  const menu = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) =>
      !root.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setOpen(false));
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  function pick(key: string) {
    setInner(key);
    onChange?.(key);
    setOpen(false);
  }

  return (
    <div className="icon-pick" ref={root}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={btn}
        type="button"
        className="icon-pick__btn"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {createElement(iconFor(current), { className: "ti", size: 18, "aria-hidden": true })}
      </button>
      {mounted &&
        createPortal(
          <div
            ref={menu}
            id={id}
            className="menu icon-pick__menu"
            style={pos}
            role="listbox"
            aria-label={label}
            data-open={open ? "" : undefined}
          >
            {Object.entries(PICKABLE_ICONS).map(([key, I]) => (
              <button
                key={key}
                type="button"
                role="option"
                aria-selected={key === current}
                className="icon-pick__opt"
                aria-label={key}
                data-tip={key}
                onClick={() => pick(key)}
              >
                <I className="ti" size={18} aria-hidden />
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

/** An icon picker that saves straight to a record. */
export function RecordIconPicker({
  kind,
  id,
  value,
  label,
}: {
  kind: IconTarget;
  id: string;
  value: string | null;
  label?: string;
}) {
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
