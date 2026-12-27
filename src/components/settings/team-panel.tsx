"use client";

import { useState } from "react";
import { inviteMember, removeMember, revokeInvite, type Role, setMemberRole } from "@/app/actions/team";
import { setHourlyCost } from "@/app/actions/time";
import { ContextTarget, type MenuEntry } from "@/components/ui/context-menu";
import { InfoTip } from "@/components/ui/info-tip";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { copyText } from "@/lib/clipboard";
import { IconAlertCircleFilled, IconTrash, IconUserPlus } from "@/lib/icons";

const ROLES: { value: Role; label: string; hint: string }[] = [
  { value: "owner", label: "Owner", hint: "Everything, including billing, owners and deleting the workspace" },
  { value: "admin", label: "Admin", hint: "Every job plus settings, branding and the team" },
  { value: "member", label: "Member", hint: "Works on every job: quotes, schedule, changes, costs and messages" },
  { value: "crew", label: "Crew", hint: "Clocks in and out from their phone, and sees nothing else. Doesn't take a seat" },
  { value: "viewer", label: "Viewer", hint: "Read-only access to every job" },
];
const LABEL = Object.fromEntries(ROLES.map((r) => [r.value, r.label])) as Record<Role, string>;

/** `hourly` is null for anyone who may not see what people cost. */
type Member = { id: string; name: string; email: string; role: Role; hourly: string | null };
type Invite = { id: string; email: string; role: Role; expired: boolean };

export function TeamPanel({ me, members, invites }: { me: { id: string; role: Role }; members: Member[]; invites: Invite[] }) {
  const run = useRunAction();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [busy, setBusy] = useState(false);
  const owner = me.role === "owner";
  const canInvite = owner || me.role === "admin";
  const canEdit = (m: Member) => canInvite && (owner || m.role !== "owner");

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await inviteMember(email, role);
      if (!r.ok) return toast(r.error, <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
      if (!r.emailed && r.link) await copyText(r.link);
      toast(r.message ?? "Invitation sent");
      setEmail("");
    } finally {
      setBusy(false);
    }
  }

  const memberMenu = (m: Member): MenuEntry[] => [
    { group: m.name },
    ...ROLES.map((r) => ({ label: `Make ${r.label.toLowerCase()}`, disabled: !canEdit(m) || m.role === r.value || (!owner && r.value === "owner"), hint: m.role === r.value ? "Current" : undefined, onSelect: () => run(() => setMemberRole(m.id, r.value)) })),
    "sep",
    { label: "Copy email", onSelect: async () => toast((await copyText(m.email)) ? "Copied" : "Couldn't copy") },
    { label: "Remove from team", icon: IconTrash, danger: true, disabled: !canEdit(m) || m.id === me.id, onSelect: () => run(() => removeMember(m.id), { confirm: { title: `Remove ${m.name}?`, body: "They lose access to every job right away. Their messages and notes stay.", confirmLabel: "Remove", tone: "danger" } }) },
  ];

  return (
    <>
      <section className="card card--stack">
        <div className="panel__head"><h3>Team</h3><span className="spacer" />{members[0]?.hourly !== null && <span className="t-caption muted team-cost">Hourly cost<InfoTip>What an hour of their work costs you, with wages and everything on top. Pace uses it to add clocked hours to each job&apos;s cost. Only owners and admins see it.</InfoTip></span>}</div>
        {canInvite && (
          <form className="team-invite" onSubmit={invite}>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" aria-label="Email to invite" />
            <Select value={role} onChange={(v) => setRole(v as Role)} aria-label="Role" options={ROLES.filter((r) => owner || r.value !== "owner").map((r) => ({ value: r.value, label: r.label }))} />
            <button type="submit" className="btn btn--primary" disabled={busy || !email}><IconUserPlus className="ti" size={14} aria-hidden />{busy ? "Inviting…" : "Invite"}</button>
          </form>
        )}
        {members.map((m) => (
          <ContextTarget key={m.id} items={() => memberMenu(m)}>
            <div className="list-row" style={{ gridTemplateColumns: m.hourly === null ? "32px minmax(0,1fr) auto" : "32px minmax(0,1fr) auto auto" }}>
              <span className="avatar">{m.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
              <div style={{ minWidth: 0 }}>
                <div className="truncate" style={{ fontWeight: 500 }}>{m.name}{m.id === me.id && <span className="muted"> (you)</span>}</div>
                <div className="t-caption muted truncate">{m.email}</div>
              </div>
              {m.hourly !== null && <HourlyCost id={m.id} name={m.name} value={m.hourly} />}
              {canEdit(m) && m.id !== me.id ? (
                <Select value={m.role} onChange={(v) => v !== m.role && run(() => setMemberRole(m.id, v as Role))} aria-label={`${m.name}'s role`} options={ROLES.filter((r) => owner || r.value !== "owner").map((r) => ({ value: r.value, label: r.label }))} />
              ) : (
                <span className="badge badge--outline">{LABEL[m.role]}</span>
              )}
            </div>
          </ContextTarget>
        ))}
      </section>
      {invites.length > 0 && (
        <section className="card card--stack">
          <div className="panel__head"><h3>Pending invitations</h3></div>
          {invites.map((i) => (
            <div key={i.id} className="list-row" style={{ gridTemplateColumns: "minmax(0,1fr) auto auto auto" }}>
              <span className="truncate">{i.email}</span>
              <span className={`badge ${i.expired ? "badge--danger" : "badge--outline"}`}>{i.expired ? "Expired" : LABEL[i.role]}</span>
              {canInvite && <button type="button" className="btn btn--ghost btn--sm" onClick={() => run(async () => { const r = await inviteMember(i.email, i.role); if (r.ok && !r.emailed && r.link) await copyText(r.link); return r; })}>Resend</button>}
              {canInvite && <button type="button" className="btn btn--ghost btn--sm" onClick={() => run(() => revokeInvite(i.id))}>Cancel</button>}
            </div>
          ))}
        </section>
      )}
      <section className="card card__pad t-caption muted">
        {ROLES.map((r) => <div key={r.value}><b>{r.label}:</b> {r.hint}</div>)}
      </section>
    </>
  );
}

function HourlyCost({ id, name, value }: { id: string; name: string; value: string }) {
  const [v, setV] = useState(value);
  const run = useRunAction();
  const save = async () => {
    if (v.trim() !== value && !(await run(() => setHourlyCost(id, v)))) setV(value);
  };
  return (
    <span className="hourly"><span aria-hidden>$</span><input className="input num" inputMode="decimal" value={v} placeholder="0" aria-label={`${name}'s hourly cost`} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></span>
  );
}
