"use client";

import { useRouter } from "next/navigation";
import { createElement, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  IconArrowRight, IconCalendarFilled, IconFileDollarFilled, IconHomeFilled, IconLayoutDashboardFilled, IconMoonFilled, IconPlus,
  IconSearch, IconSettings, IconUsers, IconArrowsHorizontal, type Icon,
} from "@/lib/icons";
import { openQuickAdd } from "./quick-add";
import { toggleTheme } from "@/lib/theme";

export type SearchItem = { id: string; kind: "job" | "client" | "quote" | "change"; label: string; hint?: string; href: string };

const OPEN_EVENT = "pace:search";
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

type Row = { id: string; group: string; label: string; hint?: string; icon: Icon; run: () => void };

const KIND: Record<SearchItem["kind"], { group: string; icon: Icon }> = {
  job: { group: "Jobs", icon: IconHomeFilled },
  client: { group: "Clients", icon: IconUsers },
  quote: { group: "Quotes", icon: IconFileDollarFilled },
  change: { group: "Changes", icon: IconArrowsHorizontal },
};

/** Scores a subsequence match: contiguous and word-start hits rank higher. 0 means no match. */
function score(text: string, q: string) {
  const t = text.toLowerCase();
  if (!q) return 1;
  const at = t.indexOf(q);
  if (at >= 0) return 100 - at + (at === 0 || t[at - 1] === " " ? 50 : 0);
  let i = 0;
  let s = 0;
  for (const ch of t) if (ch === q[i]) (i++, (s += 1));
  return i === q.length ? s : 0;
}

const noop = () => () => {};

/** Ctrl/⌘+K: jump to any job, client, quote, change or page, or run a quick action. */
export function CommandPalette({ items }: { items: SearchItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    const show = () => {
      setQ("");
      setActive(0);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => (o ? false : (show(), true)));
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => input.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);

  const rows = useMemo(() => {
    const go = (href: string) => () => router.push(href);
    const pages: Row[] = [
      { id: "p-new", group: "Actions", label: "New job", icon: IconPlus, run: go("/app/projects/new") },
      { id: "p-add", group: "Actions", label: "Add a photo, receipt, log or to-do", hint: "A", icon: IconPlus, run: () => window.setTimeout(openQuickAdd, 0) },
      { id: "p-theme", group: "Actions", label: "Toggle dark mode", icon: IconMoonFilled, run: toggleTheme },
      { id: "p-dash", group: "Pages", label: "Dashboard", icon: IconLayoutDashboardFilled, run: go("/app") },
      { id: "p-quotes", group: "Pages", label: "Quotes", icon: IconFileDollarFilled, run: go("/app/quotes") },
      { id: "p-sched", group: "Pages", label: "Schedule", icon: IconCalendarFilled, run: go("/app/schedule") },
      { id: "p-clients", group: "Pages", label: "Clients", icon: IconUsers, run: go("/app/clients") },
      { id: "p-company", group: "Settings", label: "Company settings", icon: IconSettings, run: go("/app/settings") },
      { id: "p-brand", group: "Settings", label: "Branding and logo", icon: IconSettings, run: go("/app/settings/branding") },
      { id: "p-portal", group: "Settings", label: "Client link settings", icon: IconSettings, run: go("/app/settings/client-link") },
      { id: "p-team", group: "Settings", label: "Team and invites", icon: IconUsers, run: go("/app/settings/team") },
      { id: "p-prefs", group: "Settings", label: "Preferences", icon: IconSettings, run: go("/app/settings/preferences") },
    ];
    const data: Row[] = items.map((it) => ({ id: `${it.kind}-${it.id}`, group: KIND[it.kind].group, label: it.label, hint: it.hint, icon: KIND[it.kind].icon, run: go(it.href) }));
    const needle = q.trim().toLowerCase();
    const all = [...data, ...pages];
    if (!needle) return [...pages.slice(0, 2), ...data.filter((d) => d.group === "Jobs").slice(0, 6), ...pages.slice(2)];
    return all
      .map((r) => ({ r, s: Math.max(score(r.label, needle), score(r.hint ?? "", needle) * 0.6) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.r);
  }, [items, q, router]);

  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    rows.forEach((r) => m.set(r.group, [...(m.get(r.group) ?? []), r]));
    return [...m.entries()];
  }, [rows]);
  const flat = groups.flatMap(([, rs]) => rs);

  function choose(r: Row | undefined) {
    if (!r) return;
    setOpen(false);
    r.run();
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "Enter") return e.preventDefault(), choose(flat[active]);
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const n = flat.length ? (active + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length : 0;
    setActive(n);
    list.current?.querySelector(`[data-i="${n}"]`)?.scrollIntoView({ block: "nearest" });
  }

  if (!mounted) return null;
  let i = -1;
  return createPortal(
    <>
      <div className="scrim" data-open={open ? "" : undefined} onClick={() => setOpen(false)} />
      <div className="dialog cmdk" role="dialog" aria-modal="true" aria-label="Search" data-open={open ? "" : undefined} inert={!open}>
        <div className="cmdk__bar">
          <IconSearch className="ti" size={18} aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => (setQ(e.target.value), setActive(0))}
            onKeyDown={onKey}
            placeholder="Search jobs, clients, quotes, changes…"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat[active] ? `${listId}-${active}` : undefined}
          />
          <span className="kbd">Esc</span>
        </div>
        <div ref={list} id={listId} className="cmdk__list" role="listbox">
          {!flat.length && <p className="cmdk__empty">Nothing matches “{q}”.</p>}
          {groups.map(([group, rs]) => (
            <div key={group} role="group" aria-label={group}>
              <div className="cmdk__group">{group}</div>
              {rs.map((r) => {
                i++;
                const n = i;
                return (
                  <button
                    key={r.id}
                    id={`${listId}-${n}`}
                    data-i={n}
                    type="button"
                    role="option"
                    aria-selected={n === active}
                    className="cmdk__item"
                    onMouseMove={() => active !== n && setActive(n)}
                    onClick={() => choose(r)}
                  >
                    {createElement(r.icon, { className: "ti", size: 16, "aria-hidden": true })}
                    <span className="truncate">{r.label}</span>
                    {r.hint && <span className="cmdk__hint truncate">{r.hint}</span>}
                    <IconArrowRight className="ti cmdk__go" size={14} aria-hidden />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </>,
    document.body,
  );
}

/** The sidebar's search field: a button that opens the palette. */
export function SearchButton() {
  return (
    <button type="button" className="side-search" onClick={openSearch} aria-label="Search (Ctrl K)">
      <IconSearch className="ti" size={15} aria-hidden />
      <span className="hide-collapsed">Search</span>
      <span className="kbd hide-collapsed">Ctrl K</span>
    </button>
  );
}
