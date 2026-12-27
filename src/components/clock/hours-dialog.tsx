"use client";

import { deleteHours, saveHours } from "@/app/actions/time";
import { ActionButton } from "@/components/app/action-button";
import { Field, FormDialog } from "@/components/app/form-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { Stepper } from "@/components/ui/stepper";
import { IconEdit, IconPlus, IconTrash } from "@/lib/icons";

type Option = { id: string; name: string };
export type EditableHours = { id: string; projectId: string; job: string; who: string; day: string; from: string; to: string; breakMinutes: number; note: string | null };

/** Adds a shift someone forgot, or fixes one. */
export function HoursDialog({ entry, people, jobs, day }: { entry?: EditableHours; people: Option[]; jobs: Option[]; day: string }) {
  const known = entry && !jobs.some((j) => j.id === entry.projectId) ? [{ id: entry.projectId, name: entry.job }, ...jobs] : jobs;
  return (
    <FormDialog
      trigger={entry ? <IconEdit className="ti" size={14} aria-label={`Edit ${entry.who}'s hours`} /> : <><IconPlus className="ti" size={14} aria-hidden />Add hours</>}
      triggerClassName={entry ? "icon-btn" : "btn btn--outline btn--sm"}
      title={entry ? `${entry.who}'s hours` : "Add hours"}
      submitLabel="Save hours"
      action={saveHours}
      hidden={entry ? { entryId: entry.id } : undefined}
    >
      {!entry && <Field label="Who"><Select name="memberId" aria-label="Who" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Field>}
      <Field label="Job"><Select name="projectId" defaultValue={entry?.projectId} aria-label="Job" options={known.map((j) => ({ value: j.id, label: j.name }))} /></Field>
      <Field label="Day"><DatePicker name="day" required defaultValue={entry?.day ?? day} aria-label="Day" /></Field>
      <div className="field-row">
        <Field label="Started"><input className="input" type="time" name="from" required defaultValue={entry?.from ?? "08:00"} /></Field>
        <Field label="Finished"><input className="input" type="time" name="to" required defaultValue={entry?.to ?? "16:30"} /></Field>
      </div>
      <Field label="Breaks"><Stepper name="breakMinutes" min={0} max={480} step={5} defaultValue={entry?.breakMinutes ?? 30} unit="min" aria-label="Minutes of breaks" /></Field>
      <Field label="Note"><input className="input" name="note" maxLength={300} defaultValue={entry?.note ?? ""} placeholder="Optional" /></Field>
    </FormDialog>
  );
}

export const DeleteHours = ({ id, who }: { id: string; who: string }) => (
  <ActionButton run={() => deleteHours(id)} className="icon-btn" label={`Delete ${who}'s hours`} confirm={{ title: "Delete these hours?", body: "Their cost comes off the job too. This can't be undone.", confirmLabel: "Delete", tone: "danger" }}>
    <IconTrash className="ti" size={14} aria-hidden />
  </ActionButton>
);
