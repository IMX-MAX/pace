"use client";

import { type FormEvent, type ReactNode, useOptimistic, useRef, useState, useTransition } from "react";
import { addTodo, checkTodo, deleteTodo, editTodo } from "@/app/actions/todos";
import { DatePicker } from "@/components/ui/date-picker";
import { InfoTip } from "@/components/ui/info-tip";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { canTalk, type Team, Thread, useNoted } from "@/components/team/team-thread";
import { initials } from "@/components/team/mention-box";
import type { TeamComment } from "@/server/comments";
import { daysBetween, fmtDay } from "@/lib/dates";
import { IconCalendar, IconCheck, IconChevronRight, IconMessageCircle, IconPlus, IconTrash, IconX } from "@/lib/icons";

export type TodoItem = { id: string; title: string; punch: boolean; assigneeId: string | null; dueOn: string | null; done: boolean };
type Member = { id: string; name: string };
type Draft = { title: string; assigneeId: string | null; dueOn: string | null };
type Change = { id: string; gone?: true } & Partial<Omit<TodoItem, "id">>;

const WORDS = {
  todo: { heading: "To do", add: "Add a to-do", field: "New to-do", example: "Order the hood vent", empty: "Nothing to do yet. Add the first thing you'd otherwise forget.", clear: "All done." },
  punch: { heading: "Punch list", add: "Add an item", field: "New punch list item", example: "Touch up paint by the pantry", empty: "Walk the job and add what's left to fix.", clear: "Everything's fixed. Ready to hand over." },
};

function due(day: string, today: string) {
  const n = daysBetween(today, day);
  if (n < 0) return { text: n === -1 ? "Yesterday" : `${-n} days late`, tone: "late" };
  if (n < 2) return { text: n ? "Tomorrow" : "Today", tone: n ? undefined : "today" };
  return { text: n < 7 ? fmtDay(day, { weekday: true }).split(",")[0] : fmtDay(day), tone: undefined };
}

/** Opens an item's notes when an alert's link points at it, and brings it into view. */
function Noted({ id, onNoted }: { id: string; onNoted: () => void }) {
  const here = useRef<HTMLSpanElement>(null);
  useNoted(id, () => {
    onNoted();
    requestAnimationFrame(() => here.current?.parentElement?.scrollIntoView({ block: "center", behavior: "smooth" }));
  });
  return <span ref={here} hidden />;
}

/** Writing an item, new or old: the words, who has it and when it's due. Enter saves, Escape leaves. */
function Composer({ start, field, example, members, busy, submit, onSave, onCancel, onDelete }: { start: Draft; field: string; example: string; members: Member[]; busy: boolean; submit: string; onSave: (d: Draft) => void; onCancel: () => void; onDelete?: () => void }) {
  const [title, setTitle] = useState(start.title);
  const [assignee, setAssignee] = useState(start.assigneeId ?? "");
  const [dueOn, setDueOn] = useState(start.dueOn ?? "");
  return (
    <form
      className="tick-form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (title.trim() && !busy) onSave({ title: title.trim(), assigneeId: assignee || null, dueOn: dueOn || null });
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onCancel();
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/no-autofocus -- it opens because you asked to write in it */}
      <input className="tick-form__title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={example} aria-label={field} />
      <div className="tick-form__row">
        {members.length > 1 && <Select value={assignee} onChange={setAssignee} aria-label="Who" options={[{ value: "", label: "Anyone" }, ...members.map((m) => ({ value: m.id, label: m.name }))]} />}
        <span className="tick-form__date">
          <DatePicker value={dueOn} placeholder="No date" aria-label="Due" onChange={setDueOn} />
          {dueOn && <button type="button" className="icon-btn" aria-label="Remove the date" onClick={() => setDueOn("")}><IconX className="ti" size={14} aria-hidden /></button>}
        </span>
        <span className="spacer" />
        {onDelete && <button type="button" className="icon-btn" aria-label={`Delete ${start.title}`} onClick={onDelete}><IconTrash className="ti" size={15} aria-hidden /></button>}
        <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>{onDelete ? "Cancel" : "Close"}</button>
        <button type="submit" className="btn btn--primary btn--sm" disabled={!title.trim() || busy}>{submit}</button>
      </div>
    </form>
  );
}

/** One list, to-dos or the punch list, with its own heading and count. Ticking is instant and settles once the server agrees. */
export function TodoList({ projectId, items, members, today, punch, info, aside, team, comments }: { team: Team; comments: Map<string, TeamComment[]>; projectId: string; items: TodoItem[]; members: Member[]; today: string; punch: boolean; info?: string; aside?: ReactNode }) {
  const [list, change] = useOptimistic(items, (all, c: Change) => (c.gone ? all.filter((t) => t.id !== c.id) : all.map((t) => (t.id === c.id ? { ...t, ...c } : t))));
  const [adding, setAdding] = useState(false);
  const [round, setRound] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [talking, setTalking] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [pending, start] = useTransition();
  const opener = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  const words = punch ? WORDS.punch : WORDS.todo;
  const open = list.filter((t) => !t.done);
  const done = list.filter((t) => t.done);

  function act(run: () => Promise<{ ok: boolean; error?: string }>, now?: Change, after?: () => void) {
    start(async () => {
      if (now) change(now);
      const r = await run().catch(() => ({ ok: false, error: "We couldn't reach Pace. Check your connection and try again." }));
      if (!r.ok) toast(r.error ?? "That didn't save. Try again.");
      else after?.();
    });
  }

  const remove = (t: TodoItem) => {
    setEditing(null);
    act(() => deleteTodo(t.id), { id: t.id, gone: true });
  };

  const row = (t: TodoItem) => {
    if (editing === t.id)
      return (
        <li key={t.id} className="tick tick--edit">
          <Composer
            start={t}
            field="Edit item"
            example={words.example}
            members={members}
            busy={pending}
            submit="Save"
            onCancel={() => setEditing(null)}
            onDelete={() => remove(t)}
            onSave={(d) => {
              setEditing(null);
              act(() => editTodo(t.id, d), { id: t.id, ...d });
            }}
          />
        </li>
      );
    const who = members.length > 1 ? members.find((m) => m.id === t.assigneeId)?.name : undefined;
    const said = comments.get(t.id) ?? [];
    const when = t.dueOn && !t.done ? due(t.dueOn, today) : null;
    return (
      <li key={t.id} className="tick" data-done={t.done ? "" : undefined}>
        <button type="button" role="checkbox" aria-checked={t.done} aria-label={t.title} className="tick__box" onClick={() => act(() => checkTodo(t.id, !t.done), { id: t.id, done: !t.done })}>
          <IconCheck size={13} stroke={2.6} aria-hidden />
        </button>
        <button type="button" className="tick__open" onClick={() => setEditing(t.id)}>
          <span className="sr-only">Edit </span>
          <span className="tick__title">{t.title}</span>
          {when && <span className="tick__due" data-tone={when.tone} title={fmtDay(t.dueOn)}><IconCalendar size={13} aria-hidden />{when.text}</span>}
          {who && <span className="tick__who" title={who}><span aria-hidden>{initials(who)}</span><span className="sr-only">{who}</span></span>}
        </button>
        {canTalk(team, said) && (
          <button type="button" className="icon-btn tick__talk" data-n={said.length || undefined} aria-expanded={talking === t.id} aria-label={said.length ? `${said.length} team note${said.length > 1 ? "s" : ""} on ${t.title}` : `Note to your team about ${t.title}`} onClick={() => setTalking(talking === t.id ? null : t.id)}>
            <IconMessageCircle size={15} aria-hidden />{said.length > 0 && said.length}
          </button>
        )}
        {t.done && <button type="button" className="icon-btn tick__x" aria-label={`Delete ${t.title}`} onClick={() => remove(t)}><IconX className="ti" size={13} aria-hidden /></button>}
        {talking === t.id && <Thread target={{ kind: "todo", id: t.id }} comments={said} team={team} focus onClose={() => setTalking(null)} />}
        <Noted id={t.id} onNoted={() => (setTalking(t.id), t.done && setShowDone(true))} />
      </li>
    );
  };

  return (
    <>
      <div className="panel__head">
        <h3>{words.heading}</h3>
        {info && <InfoTip>{info}</InfoTip>}
        <span className="spacer" />
        {list.length > 0 && (
          <span className="ticks__count" data-all={open.length ? undefined : ""}>
            <span className="ticks__bar" aria-hidden><i style={{ scale: `${done.length / list.length} 1` }} /></span>
            {done.length} of {list.length}
          </span>
        )}
        {aside}
      </div>
      <div className="ticks">
        {open.length > 0 ? <ul>{open.map(row)}</ul> : !adding && <p className="ticks__none">{list.length ? words.clear : words.empty}</p>}
        {adding ? (
          <Composer
            key={round}
            start={{ title: "", assigneeId: null, dueOn: null }}
            field={words.field}
            example={words.example}
            members={members}
            busy={pending}
            submit="Add"
            onCancel={() => {
              setAdding(false);
              requestAnimationFrame(() => opener.current?.focus());
            }}
            // Stays open and empties, so a walk-through can be typed in one go.
            onSave={(d) => act(() => addTodo(projectId, { ...d, punch }), undefined, () => setRound((n) => n + 1))}
          />
        ) : (
          <button ref={opener} type="button" className="ticks__add" onClick={() => setAdding(true)}><span aria-hidden><IconPlus size={14} stroke={2} /></span>{words.add}</button>
        )}
        {done.length > 0 && (
          <div className="ticks__done" data-open={showDone ? "" : undefined}>
            <button type="button" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}><IconChevronRight size={14} aria-hidden />{done.length} done</button>
            <div className="ticks__fold" inert={!showDone}><ul>{done.map(row)}</ul></div>
          </div>
        )}
      </div>
    </>
  );
}
