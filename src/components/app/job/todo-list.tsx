"use client";

import { type FormEvent, useOptimistic, useState, useTransition } from "react";
import { addTodo, checkTodo, deleteTodo } from "@/app/actions/todos";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { fmtDay } from "@/lib/dates";
import { IconCheck, IconPlus, IconX } from "@/lib/icons";

export type TodoItem = { id: string; title: string; punch: boolean; assigneeId: string | null; dueOn: string | null; done: boolean };
type Member = { id: string; name: string };

/** One list: to-dos, or the punch list. Ticking is instant and settles once the server agrees. */
export function TodoList({ projectId, items, members, today, punch }: { projectId: string; items: TodoItem[]; members: Member[]; today: string; punch: boolean }) {
  const [list, tick] = useOptimistic(items, (all, c: { id: string; done?: boolean; gone?: boolean }) => (c.gone ? all.filter((t) => t.id !== c.id) : all.map((t) => (t.id === c.id ? { ...t, done: c.done! } : t))));
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();
  const toast = useToast();
  const open = list.filter((t) => !t.done);
  const done = list.filter((t) => t.done);

  function act(run: () => Promise<{ ok: boolean; error?: string }>, change?: Parameters<typeof tick>[0], after?: () => void) {
    start(async () => {
      if (change) tick(change);
      const r = await run().catch(() => ({ ok: false, error: "We couldn't reach Pace. Check your connection and try again." }));
      if (!r.ok) toast(r.error ?? "That didn't save. Try again.");
      else after?.();
    });
  }

  function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || pending) return;
    act(
      () => addTodo(projectId, { title, punch, assigneeId: assignee || null, dueOn: dueOn || null }),
      undefined,
      () => {
        setTitle("");
        setDueOn("");
        setRound((n) => n + 1);
      },
    );
  }

  const row = (t: TodoItem) => {
    const late = !t.done && !!t.dueOn && t.dueOn < today;
    const who = members.find((m) => m.id === t.assigneeId)?.name.split(" ")[0];
    return (
      <li key={t.id} className="tick" data-done={t.done ? "" : undefined}>
        <button type="button" role="checkbox" aria-checked={t.done} aria-label={t.title} className="tick__box" onClick={() => act(() => checkTodo(t.id, !t.done), { id: t.id, done: !t.done })}>
          <IconCheck size={13} stroke={2.6} aria-hidden />
        </button>
        <span className="tick__title">{t.title}</span>
        {who && <span className="tick__who">{who}</span>}
        {t.dueOn && <span className="tick__due" data-late={late ? "" : undefined}>{late ? `Late · ${fmtDay(t.dueOn)}` : fmtDay(t.dueOn)}</span>}
        <button type="button" className="icon-btn tick__x" aria-label={`Delete ${t.title}`} onClick={() => act(() => deleteTodo(t.id), { id: t.id, gone: true })}><IconX className="ti" size={13} aria-hidden /></button>
      </li>
    );
  };

  return (
    <div className="ticks">
      <ul>{open.map(row)}</ul>
      <form className="tick-add" onSubmit={add}>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={punch ? "Touch up paint by the pantry" : "Order the hood vent"} aria-label={punch ? "New punch list item" : "New to-do"} />
        {members.length > 1 && <Select value={assignee} onChange={setAssignee} aria-label="Who" options={[{ value: "", label: "Anyone" }, ...members.map((m) => ({ value: m.id, label: m.name }))]} />}
        <DatePicker key={round} name="dueOn" placeholder="No date" aria-label="Due" onChange={setDueOn} />
        <button type="submit" className="btn btn--outline" disabled={!title.trim() || pending} aria-label={punch ? "Add to punch list" : "Add to-do"}><IconPlus className="ti" size={15} aria-hidden /></button>
      </form>
      {done.length > 0 && (
        <details className="ticks__done">
          <summary>{done.length} done</summary>
          <ul>{done.map(row)}</ul>
        </details>
      )}
    </div>
  );
}
