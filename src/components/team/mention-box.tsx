"use client";

import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { handleFor, type Person } from "@/lib/mentions";

type Props = {
  value: string;
  onChange: (v: string) => void;
  people: Person[];
  name?: string;
  label: string;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  autoFocus?: boolean;
  onSubmit?: () => void;
  onEscape?: () => void;
};

export const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/** A text box that offers your team when you type @. The names sit under the box, so they're easy to tap on a phone. */
export function MentionBox({ value, onChange, people, name, label, placeholder, maxLength = 1000, rows = 1, autoFocus, onSubmit, onEscape }: Props) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [typed, setTyped] = useState<{ at: number; text: string } | null>(null);
  const [on, setOn] = useState(0);
  const caret = useRef<number | null>(null);
  const listId = useId();
  const found = typed ? people.filter((p) => p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(typed.text)) || p.name.toLowerCase().startsWith(typed.text)).slice(0, 6) : [];

  useLayoutEffect(() => {
    if (caret.current === null || !box.current) return;
    box.current.focus();
    box.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  function look(el: HTMLTextAreaElement) {
    const m = /(?:^|[^\p{L}\p{N}._%+-])@([\p{L}\p{N}'-]{0,30})$/u.exec(el.value.slice(0, el.selectionStart));
    setTyped(m && el.selectionStart === el.selectionEnd ? { at: el.selectionStart - m[1].length, text: m[1].toLowerCase() } : null);
    setOn(0);
  }
  function pick(p: Person) {
    if (!typed) return;
    const tag = `${handleFor(p, people)} `;
    const after = value.slice(typed.at + typed.text.length).replace(/^ /, "");
    caret.current = typed.at + tag.length;
    setTyped(null);
    onChange((value.slice(0, typed.at) + tag + after).slice(0, maxLength));
  }
  function key(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (found.length) {
      const turn = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (turn) return (e.preventDefault(), setOn((n) => (n + turn + found.length) % found.length));
      if (e.key === "Enter" || e.key === "Tab") return (e.preventDefault(), pick(found[on]));
      if (e.key === "Escape") return (e.stopPropagation(), setTyped(null));
    }
    if (e.key === "Escape" && onEscape) (e.stopPropagation(), onEscape());
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && onSubmit) (e.preventDefault(), onSubmit());
  }

  return (
    <div className="tagbox">
      <textarea
        ref={box}
        name={name}
        className="tagbox__text"
        aria-label={label}
        aria-autocomplete="list"
        aria-controls={found.length ? listId : undefined}
        aria-activedescendant={found.length ? `${listId}-${on}` : undefined}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={rows}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- only set when the person just opened it to write
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => (onChange(e.target.value), look(e.target))}
        onSelect={(e) => look(e.currentTarget)}
        onBlur={() => setTyped(null)}
        onKeyDown={key}
      />
      {found.length > 0 && (
        <div className="tagbox__people" role="listbox" id={listId} aria-label="Tag someone">
          {found.map((p, i) => (
            <button key={p.id} type="button" role="option" id={`${listId}-${i}`} aria-selected={i === on} tabIndex={-1} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(p)}>
              <span aria-hidden>{initials(p.name)}</span>{p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
