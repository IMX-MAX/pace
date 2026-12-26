"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, type ReactNode, useMemo, useRef, useState } from "react";
import { type MenuAction, type MenuEntry, useContextMenu } from "@/components/ui/context-menu";
import { DatePicker } from "@/components/ui/date-picker";
import { SelectionArea, SelectionBar, useSelection } from "@/components/ui/selection";
import { type Icon, IconArrowDown, IconArrowsSort, IconArrowUp, IconCalendar, IconCheck, IconChevronDown, IconCircleDot, IconColumns3, IconCurrencyDollar, IconFilter, IconHash, IconLayoutRows, IconMail, IconPercentage, IconPhone, IconPlus, IconSearch, IconTypography } from "@/lib/icons";
import { fmtDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import { useStored } from "@/lib/use-stored";
import { ToolMenu } from "./tool-menu";
import { type Lead, WorkView } from "./work-view";

export type Tone = "plain" | "go" | "wait" | "good" | "bad";
export type Choice = { value: string; label: string; tone?: Tone; hint?: string };
type Type = "text" | "email" | "phone" | "choice" | "date" | "money" | "percent" | "number";
type Value = string | number | null | undefined;

export type Column<T> = {
  key: string;
  label: string;
  type: Type;
  width: number;
  value: (row: T) => Value;
  /** Extra words beside the value. */
  note?: (row: T) => ReactNode;
  choices?: Choice[];
  /** Draw choices as plain text rather than a coloured status. */
  quiet?: boolean;
  /** Lets the value be changed right in the cell. Resolves true once saved. */
  edit?: (row: T, value: string) => Promise<boolean>;
  editable?: (row: T) => boolean;
  /** A status whose menu does more than save the value, like marking a quote approved. */
  pick?: (row: T) => MenuEntry[];
  /** The foot of the column. Money adds up on its own. */
  total?: (rows: T[]) => string;
  /** Opening state only: the person can always show it. */
  hidden?: boolean;
};

type Saved = { hidden?: string[]; sort?: { key: string; down: boolean } | null; group?: string | null; filters?: Record<string, string[]>; widths?: Record<string, number>; shut?: string[] };
const NONE: Saved = {};

type DataGridProps<T> = {
  /** Where this person's view settings are remembered. */
  id: string;
  icon: Icon;
  title: string;
  lead: Lead;
  noun: [string, string];
  rows: T[];
  rowId: (row: T) => string;
  columns: Column<T>[];
  href?: (row: T) => string;
  menu?: (row: T, selected: T[]) => MenuEntry[];
  bulk?: (selected: T[]) => MenuAction[];
  views?: ReactNode;
  action?: ReactNode;
  /** Type a name in the last row to add a record. `per` puts that row under every group of the column. */
  add?: { label: string; placeholder: string; run: (name: string, group?: string) => Promise<boolean>; per?: string };
  groupBy?: string;
  sortBy?: { key: string; down: boolean };
  empty: ReactNode;
};

const TYPE_ICON: Record<Type, Icon> = { text: IconTypography, email: IconMail, phone: IconPhone, choice: IconCircleDot, date: IconCalendar, money: IconCurrencyDollar, percent: IconPercentage, number: IconHash };
const RIGHT = new Set<Type>(["money", "percent", "number"]);
const labelOf = <T,>(c: Column<T>, v: Value) => c.choices?.find((o) => o.value === v)?.label ?? (v === null || v === undefined || v === "" ? "None" : String(v));

/** Tables you work in: search, filter, group, sort, hide and resize columns, select many, edit in place. */
export function DataGrid<T>(props: DataGridProps<T>) {
  const { id, icon, title, noun, rows, rowId, columns, views, action, add, bulk, empty } = props;
  const [saved, setSaved] = useStored<Saved>(`pace-grid-${id}`, NONE);
  const [q, setQ] = useState("");
  const patch = (p: Partial<Saved>) => setSaved({ ...saved, ...p });

  const hidden = saved.hidden ?? columns.filter((c) => c.hidden).map((c) => c.key);
  const sort = saved.sort === undefined ? (props.sortBy ?? null) : saved.sort;
  const group = saved.group === undefined ? (props.groupBy ?? null) : saved.group;
  const filters = saved.filters ?? {};
  const [lead, ...rest] = columns;
  // The group's heading already says what its column would repeat on every row, unless you change it there.
  const shownCols = [lead, ...rest.filter((c) => !hidden.includes(c.key) && (c.key !== group || c.pick || c.edit))];
  const choiceCols = columns.filter((c) => c.type === "choice");
  const by = columns.find((c) => c.key === group);
  const filterCount = columns.reduce((a, c) => a + (filters[c.key]?.length ?? 0), 0);

  const needle = q.trim().toLowerCase();
  const found = useMemo(() => {
    const sorter = columns.find((c) => c.key === sort?.key);
    const order = sorter?.choices && new Map(sorter.choices.map((o, i) => [o.value, i]));
    const list = rows.filter(
      (r) =>
        columns.every((c) => !filters[c.key]?.length || filters[c.key].includes(String(c.value(r) ?? ""))) &&
        (!needle || columns.some((c) => (c.type === "choice" ? labelOf(c, c.value(r)) : String(c.value(r) ?? "")).toLowerCase().includes(needle))),
    );
    if (!sorter) return list;
    return list.sort((a, b) => {
      const [x, y] = [sorter.value(a), sorter.value(b)];
      // Blanks go last whichever way you sort.
      const [ex, ey] = [x === null || x === undefined || x === "", y === null || y === undefined || y === ""];
      if (ex || ey) return Number(ex) - Number(ey);
      const d = order ? (order.get(String(x)) ?? 0) - (order.get(String(y)) ?? 0) : typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
      return sort!.down ? -d : d;
    });
  }, [rows, columns, filters, needle, sort]);

  const groups = by
    ? (by.choices ?? [...new Set(found.map((r) => String(by.value(r) ?? "")))].map((value) => ({ value, label: value || "None" }) as Choice))
        .map((o) => ({ ...o, rows: found.filter((r) => String(by.value(r) ?? "") === o.value) }))
        .filter((g) => g.rows.length || (add?.per === by.key && !needle && !filterCount))
        .sort((a, b) => Number(!a.rows.length) - Number(!b.rows.length))
    : [{ value: "", label: "", tone: undefined, rows: found }];
  const shut = saved.shut ?? [];

  const widthOf = (c: Column<T>) => saved.widths?.[c.key] ?? c.width;
  const table = useRef<HTMLTableElement>(null);
  /** Widths change live on the page while dragging and are remembered on release. */
  function resize(e: React.PointerEvent, c: Column<T>) {
    e.preventDefault();
    e.stopPropagation();
    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);
    const col = table.current?.querySelector<HTMLElement>(`col[data-key="${c.key}"]`);
    const from = handle.closest("th")!.getBoundingClientRect().width;
    let w = from;
    const move = (ev: PointerEvent) => {
      w = Math.round(Math.max(90, Math.min(640, from + ev.clientX - e.clientX)));
      if (col) col.style.width = `${w}px`;
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      patch({ widths: { ...saved.widths, [c.key]: w } });
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up, { once: true });
    handle.addEventListener("pointercancel", up, { once: true });
  }

  const toggleFilter = (key: string, value: string) => {
    const on = filters[key] ?? [];
    patch({ filters: { ...filters, [key]: on.includes(value) ? on.filter((v) => v !== value) : [...on, value] } });
  };

  const span = shownCols.length + 2;
  const needs = shownCols.reduce((a, c) => a + widthOf(c), 48);
  return (
    <WorkView
      icon={icon}
      title={title}
      needs={needs}
      lead={props.lead}
      count={`${rows.length} ${rows.length === 1 ? noun[0] : noun[1]}`}
      views={views}
      tools={
        <>
          <label className="work__search">
            <IconSearch className="ti" size={16} aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this view…" aria-label={`Search ${title.toLowerCase()}`} />
          </label>
          <div className="work__tools">
            <ToolMenu
              icon={IconColumns3}
              label="Fields"
              active={0}
              groups={[{ title: "Show columns", items: rest.map((c) => ({ key: c.key, label: c.label, icon: TYPE_ICON[c.type], on: !hidden.includes(c.key), onPick: () => patch({ hidden: hidden.includes(c.key) ? hidden.filter((k) => k !== c.key) : [...hidden, c.key] }) })) }]}
            />
            {choiceCols.length > 0 && (
              <ToolMenu
                icon={IconFilter}
                label="Filter"
                active={filterCount}
                onClear={() => patch({ filters: {} })}
                groups={choiceCols.map((c) => ({ title: c.label, items: (c.choices ?? []).map((o) => ({ key: o.value, label: o.label, hint: String(rows.filter((r) => c.value(r) === o.value).length), on: Boolean(filters[c.key]?.includes(o.value)), onPick: () => toggleFilter(c.key, o.value) })) }))}
              />
            )}
            {choiceCols.length > 0 && (
              <ToolMenu single icon={IconLayoutRows} label="Group" active={by ? 1 : 0} groups={[{ items: [{ key: "none", label: "No grouping", on: !by, onPick: () => patch({ group: null }) }, ...choiceCols.map((c) => ({ key: c.key, label: c.label, icon: TYPE_ICON[c.type], on: c.key === group, onPick: () => patch({ group: c.key }) }))] }]} />
            )}
            <ToolMenu
              icon={IconArrowsSort}
              label="Sort"
              active={sort ? 1 : 0}
              onClear={() => patch({ sort: null })}
              groups={[
                { items: columns.map((c) => ({ key: c.key, label: c.label, icon: TYPE_ICON[c.type], on: sort?.key === c.key, onPick: () => patch({ sort: { key: c.key, down: sort?.key === c.key ? sort.down : false } }) })) },
                { items: [{ key: "up", label: "Low to high", icon: IconArrowUp, on: !!sort && !sort.down, disabled: !sort, onPick: () => sort && patch({ sort: { ...sort, down: false } }) }, { key: "down", label: "High to low", icon: IconArrowDown, on: !!sort?.down, disabled: !sort, onPick: () => sort && patch({ sort: { ...sort, down: true } }) }] },
              ]}
            />
          </div>
          {action}
        </>
      }
    >
      <SelectionArea className="grid-area">
        <table ref={table} className="dgrid" style={{ minWidth: needs }}>
          <colgroup>
            <col style={{ width: 48 }} />
            {shownCols.map((c) => <col key={c.key} data-key={c.key} style={{ width: widthOf(c) }} />)}
            <col />
          </colgroup>
          <thead>
            <tr>
              <th className="grid__no"><SelectAll ids={found.map(rowId)} /></th>
              {shownCols.map((c) => {
                const I = TYPE_ICON[c.type];
                const on = sort?.key === c.key;
                return (
                  <th key={c.key} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
                    <button type="button" className="grid__th" onClick={() => patch({ sort: !on ? { key: c.key, down: false } : sort.down ? null : { key: c.key, down: true } })}>
                      <I className="ti" size={15} aria-hidden />
                      <span className="truncate">{c.label}</span>
                      {on && (sort.down ? <IconArrowDown className="ti grid__dir" size={13} aria-hidden /> : <IconArrowUp className="ti grid__dir" size={13} aria-hidden />)}
                    </button>
                    <span className="grid__size" aria-hidden onPointerDown={(e) => resize(e, c)} />
                  </th>
                );
              })}
              <th aria-hidden />
            </tr>
          </thead>
          {groups.map((g) => {
            const closed = Boolean(by) && shut.includes(`${group}:${g.value}`);
            return (
              <tbody key={g.value || "all"}>
                {by && (
                  <tr className="grid__group">
                    <td colSpan={span}>
                      <button type="button" aria-expanded={!closed} onClick={() => patch({ shut: closed ? shut.filter((k) => k !== `${group}:${g.value}`) : [...shut, `${group}:${g.value}`] })}>
                        <IconChevronDown className="ti" size={14} aria-hidden />
                        {by.quiet ? <b>{g.label}</b> : <Pill choice={g} />}
                        <span className="num">{g.rows.length}</span>
                      </button>
                    </td>
                  </tr>
                )}
                {!closed && g.rows.map((r, i) => <Row key={rowId(r)} row={r} n={i + 1} cols={shownCols} all={rows} {...props} />)}
                {!closed && add && (!add.per || add.per === group) && !needle && (by === undefined || add.per === group) && <AddRow add={add} group={by ? g.value : undefined} span={span} />}
              </tbody>
            );
          })}
          {found.length > 0 && (
            <tfoot>
              <tr>
                <td className="grid__no" />
                {shownCols.map((c, i) => {
                  const sum = c.total?.(found) ?? (c.type === "money" ? cents(found.reduce((a, r) => a + Number(c.value(r) ?? 0), 0)) : "");
                  return (
                    <td key={c.key} data-right={RIGHT.has(c.type) ? "" : undefined}>
                      {i === 0 ? `${found.length} ${found.length === 1 ? noun[0] : noun[1]}` : sum}
                    </td>
                  );
                })}
                <td />
              </tr>
            </tfoot>
          )}
        </table>
        {rows.length === 0 && <div className="grid-empty">{empty}</div>}
        {rows.length > 0 && found.length === 0 && (
          <div className="grid-none">
            Nothing matches.
            <button type="button" className="btn btn--outline btn--sm" onClick={() => (setQ(""), patch({ filters: {} }))}>Clear search and filters</button>
          </div>
        )}
        {bulk && (
          <SelectionBar
            noun={noun}
            actions={(ids) => {
              const sel = rows.filter((r) => ids.includes(rowId(r)));
              return sel.length ? bulk(sel) : [];
            }}
          />
        )}
      </SelectionArea>
    </WorkView>
  );
}

function SelectAll({ ids }: { ids: string[] }) {
  const { selected, set, clear } = useSelection();
  const all = ids.length > 0 && ids.every((i) => selected.includes(i));
  return <Tick on={all} some={!all && selected.length > 0} label="Select all" onClick={() => (all ? clear() : set(ids))} />;
}

function Tick({ on, some = false, label, onClick }: { on: boolean; some?: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={some ? "mixed" : on} aria-label={label} className="grid__tick" onClick={onClick}>
      {on && <IconCheck className="ti" size={12} stroke={3} aria-hidden />}
    </button>
  );
}

function Row<T>({ row, n, cols, all, rowId, columns, href, menu }: { row: T; n: number; cols: Column<T>[]; all: T[] } & DataGridProps<T>) {
  const id = rowId(row);
  const { has, selected, set } = useSelection();
  const openMenu = useContextMenu();
  const router = useRouter();
  const on = has(id);
  const entries = () => menu?.(row, all.filter((r) => selected.includes(rowId(r)))) ?? [];
  const name = labelOf(columns[0], columns[0].value(row));
  return (
    <tr
      data-select-id={id}
      data-selected={on ? "" : undefined}
      onClick={(e) => {
        // The row opens its record; anything you can use inside it keeps its own job.
        if (!href || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as HTMLElement).closest("a, button, input, .datepick")) return;
        router.push(href(row));
      }}
      onContextMenu={(e) => {
        if (!menu || (e.target as HTMLElement).closest("input")) return;
        e.preventDefault();
        openMenu(e, entries());
      }}
      onKeyDown={(e) => {
        if (!menu || (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10"))) return;
        e.preventDefault();
        const r = (e.target as HTMLElement).getBoundingClientRect();
        openMenu({ clientX: r.left + 12, clientY: r.bottom + 4 }, entries());
      }}
    >
      <td className="grid__no">
        <span className="num" aria-hidden>{n}</span>
        <Tick on={on} label={`Select ${name}`} onClick={() => set(on ? selected.filter((s) => s !== id) : [...selected, id])} />
      </td>
      {cols.map((c, i) => (
        <td key={c.key} data-right={RIGHT.has(c.type) ? "" : undefined}>
          {i === 0 && !c.edit && href ? (
            <Link href={href(row)} draggable={false} className="grid__name">
              <span className="truncate">{name}</span>
              {c.note && <span className="grid__note truncate">{c.note(row)}</span>}
            </Link>
          ) : (
            <Cell row={row} col={c} name={name} />
          )}
        </td>
      ))}
      <td />
    </tr>
  );
}

function Cell<T>({ row, col, name }: { row: T; col: Column<T>; name: string }) {
  const openMenu = useContextMenu();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const raw = saving ?? col.value(row);
  const blank = raw === null || raw === undefined || raw === "";
  const can = Boolean(col.edit) && (col.editable?.(row) ?? true);
  const label = `${col.label} for ${name}`;

  async function save(next: string) {
    setEditing(false);
    if (next === String(col.value(row) ?? "")) return;
    setSaving(next);
    await col.edit!(row, next);
    setSaving(null);
  }

  if (col.type === "choice") {
    const choice = col.choices?.find((o) => o.value === raw) ?? { value: "", label: "None" };
    if (col.quiet) return <span className="truncate grid__text">{choice.label}</span>;
    if (!can && !col.pick) return <Pill choice={choice} />;
    return (
      <button
        type="button"
        className="grid__pick"
        aria-label={`${label}: ${choice.label}`}
        aria-haspopup="menu"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          openMenu({ clientX: r.left, clientY: r.bottom + 4 }, col.pick ? col.pick(row) : (col.choices ?? []).map((o) => ({ label: o.label, disabled: o.value === raw, hint: o.value === raw ? "Current" : undefined, onSelect: () => save(o.value) })));
        }}
      >
        <Pill choice={choice} opens />
      </button>
    );
  }
  if (col.type === "date") {
    if (can) return <DatePicker value={String(raw ?? "")} placeholder="Add a date" aria-label={label} onChange={(d) => void save(d)} />;
    return <span className={blank ? "grid__blank" : "grid__text num"}>{blank ? "–" : fmtDay(String(raw))}{col.note && <span className="grid__note"> {col.note(row)}</span>}</span>;
  }
  if (col.type === "percent") {
    const v = Math.max(0, Math.min(100, Number(raw ?? 0)));
    return (
      <span className="grid__pct num">
        {v}%
        <i aria-hidden><i style={{ width: `${v}%` }} /></i>
      </span>
    );
  }
  if (col.type === "money") return <span className={blank || !raw ? "grid__blank num" : "num"}>{cents(Number(raw ?? 0))}</span>;
  if (editing)
    return (
      <input
        className="grid__input"
        type={col.type === "email" ? "email" : col.type === "phone" ? "tel" : "text"}
        defaultValue={String(raw ?? "")}
        maxLength={col.type === "email" ? 254 : col.type === "phone" ? 40 : 80}
        aria-label={label}
        autoFocus
        onFocus={(e) => e.currentTarget.select()}
        onBlur={(e) => void save(e.currentTarget.value.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            e.currentTarget.value = String(col.value(row) ?? "");
            setEditing(false);
          }
        }}
      />
    );
  if (can)
    return (
      <button type="button" className="grid__edit" aria-label={`${label}: ${blank ? "empty" : raw}. Edit`} data-blank={blank ? "" : undefined} onClick={() => setEditing(true)}>
        <span className="truncate">{blank ? `Add ${col.label.toLowerCase()}` : String(raw)}</span>
      </button>
    );
  return (
    <span className={blank ? "grid__blank" : "grid__text truncate num"}>
      {blank ? "–" : String(raw)}
      {col.note && <span className="grid__note"> {col.note(row)}</span>}
    </span>
  );
}

/** A status you can read across a room: an open ring, a turning one, or a tick. */
export function Pill({ choice, opens = false }: { choice: Pick<Choice, "label" | "tone">; opens?: boolean }) {
  const tone = choice.tone ?? "plain";
  return (
    <span className="pill" data-tone={tone}>
      <i aria-hidden>{tone === "good" && <IconCheck className="ti" size={10} stroke={4} />}</i>
      {choice.label}
      {opens && <IconChevronDown className="ti pill__more" size={13} aria-hidden />}
    </span>
  );
}

function AddRow<T>({ add, group, span }: { add: NonNullable<DataGridProps<T>["add"]>; group?: string; span: number }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function go() {
    const el = input.current;
    const name = el?.value.trim();
    if (!el || busy) return;
    if (!name) return setOpen(false);
    setBusy(true);
    const ok = await add.run(name, group);
    setBusy(false);
    // Stays open so a list of names goes in one after another.
    if (ok && input.current) {
      input.current.value = "";
      input.current.focus();
    }
  }
  return (
    <tr className="grid__add">
      <td className="grid__no" />
      <td colSpan={span - 1}>
        {open ? (
          <span className="grid__adding">
            <input
              ref={input}
              className="grid__input"
              style={{ "--w": "280px" } as CSSProperties}
              autoFocus
              maxLength={80}
              placeholder={add.placeholder}
              aria-label={add.label}
              readOnly={busy}
              onKeyDown={(e) => {
                if (e.key === "Enter") void go();
                if (e.key === "Escape") setOpen(false);
              }}
              onBlur={(e) => !busy && !e.currentTarget.value.trim() && setOpen(false)}
            />
            <button type="button" className="btn btn--primary btn--xs" disabled={busy} onClick={() => void go()}>{busy ? "Adding…" : "Add"}</button>
          </span>
        ) : (
          <button type="button" className="grid__new" onClick={() => setOpen(true)}>
            <IconPlus className="ti" size={15} aria-hidden />
            {add.label}
          </button>
        )}
      </td>
    </tr>
  );
}
