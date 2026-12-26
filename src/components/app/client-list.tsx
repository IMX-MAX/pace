"use client";

import { EmptyArt } from "@/components/art/empty-art";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { type ClientInput, createClient, deleteClients, updateClient } from "@/app/actions/clients";
import { setProjectStatus } from "@/app/actions/projects";
import type { MenuAction, MenuEntry } from "@/components/ui/context-menu";
import { SidePanel } from "@/components/ui/side-panel";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { PROJECT_STATUSES, type ProjectStatus, STATUS_LABEL } from "@/content/project-status";
import { copyText } from "@/lib/clipboard";
import { IconArrowRight, IconCopy, IconEdit, IconMail, IconPlus, IconTrash, IconUserPlus, IconUsers } from "@/lib/icons";
import { Field, FormDialog } from "./form-dialog";
import { type Choice, type Column, DataGrid } from "./grid/data-grid";

export type ClientRow = { id: string; name: string; email: string | null; phone: string | null; since: string; jobs: number; work?: { id: string; name: string; status: ProjectStatus }[]; waiting?: number; openCents?: number };
const STATE: Choice[] = [
  { value: "waiting", label: "Waiting on them", tone: "wait" },
  { value: "active", label: STATUS_LABEL.active, tone: "go" },
  { value: "quoting", label: STATUS_LABEL.quoting, tone: "plain" },
  { value: "complete", label: STATUS_LABEL.complete, tone: "good" },
  { value: "none", label: "No job", tone: "plain" },
];
/** A client is wherever their liveliest job is. */
const stateOf = (c: ClientRow) => (c.waiting ? "waiting" : ((["active", "quoting", "complete"] as const).find((s) => c.work?.some((j) => j.status === s)) ?? "none"));
const input = (c: ClientRow): ClientInput => ({ name: c.name, email: c.email ?? "", phone: c.phone ?? "" });

/** Every client in one table. Email and phone are edited right in their cells. */
export function ClientList({ clients }: { clients: ClientRow[] }) {
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const run = useRunAction();
  const menu = useClientMenu((c) => (setEditing(c), setOpen(true)));
  const close = useCallback(() => setOpen(false), []);
  const columns = useMemo<Column<ClientRow>[]>(
    () => [
      { key: "name", label: "Client", type: "text", width: 220, value: (c) => c.name },
      {
        key: "status",
        label: "Status",
        type: "choice",
        width: 170,
        value: stateOf,
        choices: STATE,
        // The status is their job's, so changing it here changes it everywhere.
        pick: (c) =>
          c.work?.length
            ? c.work.flatMap((j): MenuEntry[] => [
                { group: j.name },
                ...PROJECT_STATUSES.map((s) => ({ label: STATUS_LABEL[s], disabled: s === j.status, hint: s === j.status ? "Current" : undefined, onSelect: () => run(() => setProjectStatus(j.id, s)) })),
              ])
            : [{ label: "Start a job for them", icon: IconPlus, href: `/app/projects/new?client=${c.id}` }],
      },
      { key: "email", label: "Email", type: "email", width: 215, value: (c) => c.email, edit: (c, email) => run(() => updateClient(c.id, { ...input(c), email })) },
      { key: "phone", label: "Phone", type: "phone", width: 140, value: (c) => c.phone, edit: (c, phone) => run(() => updateClient(c.id, { ...input(c), phone })) },
      { key: "jobs", label: "Jobs", type: "number", width: 86, value: (c) => c.jobs, total: (l) => String(l.reduce((a, c) => a + c.jobs, 0)) },
      { key: "openCents", label: "Open work", type: "money", width: 130, value: (c) => c.openCents ?? 0 },
      { key: "since", label: "Client since", type: "date", width: 140, value: (c) => c.since },
    ],
    [run],
  );
  return (
    <>
      <DataGrid
        id="clients"
        icon={IconUsers}
        title="Clients"
        lead={{ scene: "rooftops", info: "Open a client to see their jobs, money and history. They never need an account." }}
        noun={["client", "clients"]}
        rows={clients}
        rowId={(c) => c.id}
        columns={columns}
        href={(c) => `/app/clients/${c.id}`}
        sortBy={{ key: "name", down: false }}
        menu={menu}
        bulk={(sel) => menu(sel[0], sel).filter((e): e is MenuAction => typeof e === "object" && "label" in e && !e.label.startsWith("New job") && !e.label.startsWith("Edit"))}
        add={{
          label: "New client",
          placeholder: "Name, then Enter",
          run: (name) => {
            const form = new FormData();
            form.set("name", name);
            return run(() => createClient(null, form));
          },
        }}
        action={
          <FormDialog
            trigger={<><IconUserPlus className="ti" size={15} aria-hidden /><span>New client</span></>}
            triggerClassName="btn btn--primary btn--sm work__go"
            title="New client"
            submitLabel="Add client"
            action={createClient}
            onDone={(r) => r.ok && router.push(`/app/clients/${(r.data as { id: string }).id}`)}
          >
            <Field label="Name"><input className="input" name="name" required maxLength={80} autoComplete="off" /></Field>
            <Field label="Email"><input className="input" name="email" type="email" maxLength={254} autoComplete="off" /></Field>
            <Field label="Phone"><input className="input" name="phone" type="tel" maxLength={40} autoComplete="off" /></Field>
          </FormDialog>
        }
        empty={<><EmptyArt scene="street" /><p>Add a client here, or while creating a job.</p></>}
      />
      <SidePanel open={open} onClose={close} title="Edit client" sub={editing?.name}>
        {editing && <ClientForm key={editing.id + String(open)} client={editing} onDone={close} />}
      </SidePanel>
    </>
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
        body: jobs ? `${jobs === 1 ? "Their job stays" : `Their ${jobs} jobs stay`}, with no client attached. Client links keep working.` : "They have no jobs. This can't be undone.",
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
      { label: "Open client", icon: IconArrowRight, onSelect: () => router.push(`/app/clients/${c.id}`) },
      { label: "New job for this client", icon: IconPlus, onSelect: () => router.push(`/app/projects/new?client=${c.id}`) },
      { label: "Edit client…", icon: IconEdit, onSelect: () => onEdit(c) },
      ...shared,
      "sep",
      { label: "Remove client", icon: IconTrash, danger: true, onSelect: remove([c]) },
    ];
  };
}

export function ClientForm({ client, onDone }: { client: ClientRow; onDone: () => void }) {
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
