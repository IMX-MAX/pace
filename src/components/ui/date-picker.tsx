"use client";

import { IconCalendar, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePopover } from "@/lib/use-popover";
import { clearInvalid } from "./form-guard";

type DatePickerProps = {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  min?: string;
  required?: boolean;
  placeholder?: string;
  "aria-label"?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s?: string) => {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const shift = (s: string, days: number) => {
  const d = parse(s)!;
  d.setDate(d.getDate() + days);
  return iso(d);
};
const addMonths = (s: string, n: number) => {
  const d = parse(s)!;
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
};
const label = (s: string) => parse(s)!.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** The kit's date field: an input-styled trigger and a month calendar, in place of the native date picker. */
export function DatePicker({ name, value, defaultValue, onChange, min, required, placeholder = "Pick a date", ...rest }: DatePickerProps) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(288);
  const [cursor, setCursor] = useState("");
  const [today, setToday] = useState("");
  const proxy = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open || !cursor) return;
    const raf = requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>(`[data-iso="${cursor}"]`)?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open, cursor, menu]);

  function toggle() {
    if (!open) {
      const now = iso(new Date());
      setToday(now);
      setCursor(current || (min && min > now ? min : now));
    }
    setOpen(!open);
  }

  function pick(next: string) {
    setInner(next);
    onChange?.(next);
    clearInvalid(proxy.current);
    setOpen(false);
    trigger.current?.focus();
  }

  function onGridKey(e: KeyboardEvent) {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => shift(cursor, -1),
      ArrowRight: () => shift(cursor, 1),
      ArrowUp: () => shift(cursor, -7),
      ArrowDown: () => shift(cursor, 7),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
      Home: () => shift(cursor, -parse(cursor)!.getDay()),
      End: () => shift(cursor, 6 - parse(cursor)!.getDay()),
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    setCursor(moves[e.key]());
  }

  const view = parse(cursor) ?? new Date(2000, 0, 1);
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });

  return (
    <div className="datepick" data-proxy-host="">
      <button
        ref={trigger}
        type="button"
        className="input datepick__btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        aria-label={rest["aria-label"]}
        onClick={toggle}
      >
        <IconCalendar className="ti" size={16} aria-hidden />
        <span className={current ? "truncate" : "truncate muted"}>{current ? label(current) : placeholder}</span>
      </button>
      <input ref={proxy} className="proxy-input" tabIndex={-1} aria-hidden name={name} value={current} required={required} data-missing="Pick a date." onChange={() => {}} />
      {mounted &&
        createPortal(
          <div ref={menu} id={id} className="menu datepick__menu" role="dialog" aria-label={rest["aria-label"] ?? "Choose a date"} style={pos} data-open={open ? "" : undefined}>
            <div className="datepick__head">
              <b aria-live="polite">{view.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</b>
              <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setCursor(addMonths(cursor, -1))}>
                <IconChevronLeft className="ti" size={16} aria-hidden />
              </button>
              <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))}>
                <IconChevronRight className="ti" size={16} aria-hidden />
              </button>
            </div>
            <div className="datepick__grid" role="grid" onKeyDown={onGridKey}>
              {WEEK.map((w) => <span key={w} className="datepick__dow" aria-hidden>{w}</span>)}
              {days.map((d) => {
                const s = iso(d);
                return (
                  <button
                    key={s}
                    type="button"
                    role="gridcell"
                    data-iso={s}
                    className="datepick__day"
                    tabIndex={s === cursor ? 0 : -1}
                    aria-selected={s === current}
                    aria-label={label(s)}
                    data-outside={d.getMonth() !== view.getMonth() ? "" : undefined}
                    data-today={s === today ? "" : undefined}
                    disabled={Boolean(min && s < min)}
                    onClick={() => pick(s)}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="datepick__foot">
              <button type="button" className="btn btn--ghost btn--xs" disabled={Boolean(min && today < min)} onClick={() => pick(today)}>Today</button>
              {!required && current && <button type="button" className="btn btn--ghost btn--xs" onClick={() => pick("")}>Clear</button>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
