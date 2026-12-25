"use client";

import { AsciiArt } from "@/components/art/ascii-art";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type ClientInput, deleteClients, updateClient } from "@/app/actions/clients";
import { ContextTarget, type MenuAction, type MenuEntry } from "@/components/ui/context-menu";
import { SelectionArea, SelectionBar, useSelection } from "@/components/ui/selection";
import { SidePanel } from "@/components/ui/side-panel";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { copyText } from "@/lib/clipboard";
import { IconCopy, IconEdit, IconMail, IconPlus, IconTrash } from "@/lib/icons";
import { Field } from "./form-dialog";

export type ClientRow = { id: string; name: string; email: string | null; phone: string | null; since: string; jobs: number };

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** Clients with right-click actions, drag to select and bulk email/remove. */
export function ClientList({ clients }: { clients: ClientRow[] }) {
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <SelectionArea className="card card--stack rise" as="section">
      {clients.length === 0 && <div className="empty"><AsciiArt name="house" /><p>Clients are added when you create a job.</p></div>}
      <Rows clients={clients} onEdit={(c) => (setEditing(c), setOpen(true))} />
      <Bar clients={clients} />
      <SidePanel open={open} onClose={() => setOpen(false)} title="Edit client" sub={editing?.name}>
        {editing && <ClientForm key={editing.id + String(open)} client={editing} onDone={() => setOpen(false)} />}
      </SidePanel>
    </SelectionArea>
  );
}

function useClientMenu(onEdit: (c: ClientRow) => void) {
  const run = useRunAction();
  const toast = useToast();
  const router = useRouter();
  const remove = (list: ClientRow[]) => () => {
    const jobs = list.reduce((a, c) => a + c.jobs, 0);
    return run(() => deleteClients(list.map((c) => c.id)), {
      confirm: {
        title: list.length > 1 ? `Remove ${list.length} clients?` : `Remove ${list[0].name}?`,
        body: jobs ? `Their ${jobs} job${jobs === 1 ? "" : "s"} stay, with no client attached. Client links keep working.` : "They have no jobs. This can't be undone.",
        confirmLabel: "Remove",
        tone: "danger",
      },
    });
  };
  const emails = (list: ClientRow[]) => list.map((c) => c.email).filter(Boolean) as string[];
  return (c: ClientRow, sel: ClientRow[]): MenuEntry[] => {
    const many = sel.length > 1 && sel.some((s) => s.id === c.id) ? sel : [c];
    const mail = emails(many);
    const shared: MenuAction[] = [
      { label: mail.length > 1 ? `Copy ${mail.length} emails` : "Copy email", icon: IconCopy, disabled: !mail.length, onSelect: async () => toast((await copyText(mail.join(", "))) ? "Copied" : "Couldn't copy") },
      { label: many.length > 1 ? "Email them" : "Send an email", icon: IconMail, disabled: !mail.length, onSelect: () => void (window.location.href = `mailto:${many.length > 1 ? `?bcc=${mail.join(",")}` : mail[0]}`) },
    ];
    if (many.length > 1) return [{ group: `${many.length} clients selected` }, ...shared, "sep", { label: `Remove ${many.length} clients`, icon: IconTrash, danger: true, onSelect: remove(many) }];
    return [
      { label: "New job for this client", icon: IconPlus, onSelect: () => router.push(`/app/projects/new?client=${c.id}`) },
      { label: "Edit client…", icon: IconEdit, onSelect: () => onEdit(c) },
      ...shared,
      "sep",
      { label: "Remove client", icon: IconTrash, danger: true, onSelect: remove([c]) },
    ];
  };
}

function Rows({ clients, onEdit }: { clients: ClientRow[]; onEdit: (c: ClientRow) => void }) {
  const { has, selected } = useSelection();
  const menu = useClientMenu(onEdit);
  return (
    <div className="view-swap">
      {clients.map((c, i) => (
        <ContextTarget key={c.id} items={() => menu(c, clients.filter((x) => selected.includes(x.id)))}>
          <div className="list-row client-row" data-select-id={c.id} data-selected={has(c.id) ? "" : undefined} style={{ gridTemplateColumns: "32px minmax(0,1fr) auto auto", "--i": i } as React.CSSProperties}>
            <span className="avatar">{initials(c.name)}</span>
            <div style={{ minWidth: 0 }}>
              <div className="truncate" style={{ fontWeight: 500 }}>{c.name}</div>
              <div className="t-caption muted truncate">{[c.email, c.phone, `since ${c.since}`].filter(Boolean).join(" · ")}</div>
            </div>
            <span className="badge badge--outline">{c.jobs} job{c.jobs === 1 ? "" : "s"}</span>
            <span className="row" style={{ gap: 4 }} data-no-marquee>
              <button type="button" className="icon-btn" aria-label={`Edit ${c.name}`} data-tip="Edit" onClick={() => onEdit(c)}><IconEdit className="ti" size={14} aria-hidden /></button>
              <Link className="btn btn--outline btn--sm" href={`/app/projects/new?client=${c.id}`}><IconPlus className="ti" size={14} aria-hidden />New job</Link>
            </span>
          </div>
        </ContextTarget>
      ))}
    </div>
  );
}

function Bar({ clients }: { clients: ClientRow[] }) {
  const menu = useClientMenu(() => {});
  return (
    <SelectionBar
      noun={["client", "clients"]}
      actions={(ids) => {
        const sel = clients.filter((c) => ids.includes(c.id));
        if (!sel.length) return [];
        return menu(sel[0], sel.length > 1 ? sel : sel).filter((e): e is MenuAction => typeof e === "object" && "label" in e && !e.label.startsWith("New job") && !e.label.startsWith("Edit"));
      }}
    />
  );
}

function ClientForm({ client, onDone }: { client: ClientRow; onDone: () => void }) {
  const run = useRunAction();
  const [v, setV] = useState<ClientInput>({ name: client.name, email: client.email ?? "", phone: client.phone ?? "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ClientInput) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form
      className="stack"
      style={{ gap: 12 }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const ok = await run(() => updateClient(client.id, v));
        setBusy(false);
        if (ok) onDone();
      }}
    >
      <Field label="Name"><input className="input" value={v.name} onChange={set("name")} required maxLength={80} /></Field>
      <Field label="Email" hint="Where their client link and updates go."><input className="input" type="email" value={v.email} onChange={set("email")} maxLength={254} /></Field>
      <Field label="Phone"><input className="input" type="tel" value={v.phone} onChange={set("phone")} maxLength={40} /></Field>
      <div className="side-panel__actions">
        <button type="button" className="btn btn--outline" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? "Saving…" : "Save client"}</button>
      </div>
    </form>
  );
}
