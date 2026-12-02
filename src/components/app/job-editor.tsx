"use client";

import { createContext, type ReactNode, useCallback, useContext, useState } from "react";
import { getJobDetails, type JobDetails, updateJobDetails } from "@/app/actions/project-details";
import { ColorSwatches } from "@/components/ui/color-swatches";
import { DatePicker } from "@/components/ui/date-picker";
import { IconPicker } from "@/components/ui/icon-picker";
import { Select } from "@/components/ui/select";
import { SidePanel } from "@/components/ui/side-panel";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { IconAlertCircleFilled, IconEdit } from "@/lib/icons";
import { Field } from "./form-dialog";

const Ctx = createContext<(projectId: string) => void>(() => {});

/** Open the Edit details panel for a job from anywhere in the back office. */
export const useJobEditor = () => useContext(Ctx);

export function JobEditorProvider({ children }: { children: ReactNode }) {
  const [job, setJob] = useState<JobDetails | null>(null);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const edit = useCallback(
    async (id: string) => {
      const d = await getJobDetails(id);
      if (!d) return toast("Couldn't load that job. Refresh and try again.", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
      setJob(d);
      setOpen(true);
    },
    [toast],
  );
  const close = useCallback(() => setOpen(false), []);
  return (
    <Ctx.Provider value={edit}>
      {children}
      <SidePanel open={open} onClose={close} title="Edit job details" sub={job?.name}>
        {job && <JobForm key={job.id + String(open)} job={job} onDone={close} />}
      </SidePanel>
    </Ctx.Provider>
  );
}

function JobForm({ job, onDone }: { job: JobDetails; onDone: () => void }) {
  const run = useRunAction();
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState({
    name: job.name,
    address: job.address,
    startsOn: job.startsOn,
    finishesOn: job.finishesOn,
    icon: job.icon,
    color: job.color,
    clientId: job.client?.id ?? (job.clients.length ? "" : "new"),
    client: { name: job.client?.name ?? "", email: job.client?.email ?? "", phone: job.client?.phone ?? "" },
  });
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((x) => ({ ...x, [k]: val }));
  const setClient = (k: keyof typeof v.client) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, client: { ...x.client, [k]: e.target.value } }));

  function pickClient(id: string) {
    if (id === "new") return setV((x) => ({ ...x, clientId: "new", client: { name: "", email: "", phone: "" } }));
    const c = job.clients.find((x) => x.id === id);
    setV((x) => ({ ...x, clientId: id, client: { name: c?.name ?? "", email: c?.email ?? "", phone: id === job.client?.id ? job.client.phone : "" } }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await run(() => updateJobDetails(job.id, v));
    setBusy(false);
    if (ok) onDone();
  }

  return (
    <form className="stack edit-job" style={{ gap: 18 }} onSubmit={save}>
      <fieldset className="stack" style={{ gap: 12 }}>
        <legend className="t-ui">Job</legend>
        <Field label="Job name" hint="Clients see this at the top of their link.">
          <input className="input" value={v.name} onChange={(e) => set("name", e.target.value)} required maxLength={80} data-autofocus />
        </Field>
        <Field label="Address">
          <input className="input" value={v.address} onChange={(e) => set("address", e.target.value)} maxLength={160} placeholder="41 Linden Ave, Toronto" />
        </Field>
        <div className="field-row">
          <Field label="Start date"><DatePicker value={v.startsOn} onChange={(d) => set("startsOn", d)} aria-label="Start date" /></Field>
          <Field label="Target finish"><DatePicker value={v.finishesOn} min={v.startsOn || undefined} onChange={(d) => set("finishesOn", d)} aria-label="Target finish" /></Field>
        </div>
      </fieldset>
      <fieldset className="stack" style={{ gap: 12 }}>
        <legend className="t-ui">Look</legend>
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <span className="project__icon" style={{ width: 40, height: 40, borderRadius: 11 }} data-color={v.color || undefined}>
            <IconPicker value={v.icon ?? ""} onChange={(k) => set("icon", k || null)} label="Job icon" />
          </span>
          <ColorSwatches value={v.color} onChange={(k) => set("color", k)} label="Job color" />
        </div>
        <span className="t-caption muted">The color tints this job&apos;s icon in the sidebar and lists.</span>
      </fieldset>
      <fieldset className="stack" style={{ gap: 12 }}>
        <legend className="t-ui">Client</legend>
        <Field label="Client">
          <Select
            value={v.clientId}
            onChange={pickClient}
            aria-label="Client"
            options={[...job.clients.map((c) => ({ value: c.id, label: c.name })), { value: "new", label: "+ New client" }]}
          />
        </Field>
        <Field label="Name"><input className="input" value={v.client.name} onChange={setClient("name")} maxLength={80} required={v.clientId === "new"} /></Field>
        <div className="field-row">
          <Field label="Email"><input className="input" type="email" value={v.client.email} onChange={setClient("email")} maxLength={254} /></Field>
          <Field label="Phone"><input className="input" type="tel" value={v.client.phone} onChange={setClient("phone")} maxLength={40} /></Field>
        </div>
        {v.clientId && v.clientId !== "new" && <span className="t-caption muted">Editing these updates the client everywhere they appear.</span>}
      </fieldset>
      <div className="side-panel__actions">
        <button type="button" className="btn btn--outline" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          <IconEdit className="ti" size={14} aria-hidden />
          {busy ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}
