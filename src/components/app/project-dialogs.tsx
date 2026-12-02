"use client";

import { IconCalendarPlus, IconMessageQuestion, IconNote, IconReceipt, IconSend } from "@tabler/icons-react";
import { addPhase } from "@/app/actions/schedule";
import { askDecision } from "@/app/actions/decisions";
import { sendChange } from "@/app/actions/changes";
import { addCost, addNote } from "@/app/actions/private";
import { recordPayment } from "@/app/actions/bill";
import { useToast } from "@/components/ui/toast";
import { DatePicker } from "@/components/ui/date-picker";
import { IconPicker } from "@/components/ui/icon-picker";
import { Select } from "@/components/ui/select";
import { Stepper } from "@/components/ui/stepper";
import { Field, FormDialog } from "./form-dialog";

type Base = { projectId: string };

const COST_KINDS = [
  { value: "materials", label: "Materials" },
  { value: "labour", label: "Labour" },
  { value: "subcontractor", label: "Subcontractor" },
  { value: "permit", label: "Permit" },
  { value: "other", label: "Other" },
];
type Phase = { id: string; name: string };

export function SendChangeDialog({ projectId, clientFirst, className = "tpill" }: Base & { clientFirst: string; className?: string }) {
  const toast = useToast();
  return (
    <FormDialog
      trigger={<><IconSend className="ti" size={16} aria-hidden />Send a change</>}
      triggerClassName={className}
      title="Send a change for approval"
      description={`${clientFirst} sees the work, the price difference and the schedule effect before approving.`}
      submitLabel={`Send to ${clientFirst}`}
      action={sendChange}
      hidden={{ projectId }}
      onDone={(r) => r.ok && toast(`CO-${(r.data as { number: number }).number} sent to ${clientFirst}`)}
    >
      <Field label="What's changing"><div className="input-with-icon"><IconPicker name="icon" defaultValue="electrical" label="Icon" /><input className="input" name="title" required maxLength={120} placeholder="Two extra island outlets" /></div></Field>
      <Field label="Details" hint="Optional. What's included, materials, anything they should know."><textarea className="input" name="description" maxLength={600} /></Field>
      <div className="field-row">
        <Field label="Price difference ($)" hint="Use a minus for a credit."><input className="input num" name="amount" inputMode="decimal" required placeholder="420" /></Field>
        <Field label="Schedule effect (days)"><Stepper name="days" min={-60} max={120} defaultValue={0} unit="days" aria-label="Schedule effect in days" /></Field>
      </div>
    </FormDialog>
  );
}

export function AddPhaseDialog({ projectId, defaultStart }: Base & { defaultStart?: string }) {
  return (
    <FormDialog trigger={<><IconCalendarPlus className="ti" size={14} aria-hidden />Add phase</>} triggerClassName="btn btn--outline btn--sm" title="Add a phase" description="Phases show on the client's timeline and the schedule across jobs." submitLabel="Add phase" action={addPhase} hidden={{ projectId }}>
      <Field label="Phase"><div className="input-with-icon"><IconPicker name="icon" defaultValue="wall" label="Icon" /><input className="input" name="name" required maxLength={80} placeholder="Drywall + mudding" /></div></Field>
      <div className="field-row">
        <Field label="Starts"><DatePicker name="startsOn" required defaultValue={defaultStart} aria-label="Starts" /></Field>
        <Field label="Ends"><DatePicker name="endsOn" required defaultValue={defaultStart} aria-label="Ends" /></Field>
      </div>
    </FormDialog>
  );
}

export function AskDecisionDialog({ projectId, phases, clientFirst }: Base & { phases: Phase[]; clientFirst: string }) {
  return (
    <FormDialog trigger={<><IconMessageQuestion className="ti" size={14} aria-hidden />Ask the client</>} triggerClassName="btn btn--outline btn--sm" title="Ask the client to decide" description={`For choices with no price difference. ${clientFirst} picks one on their link.`} submitLabel="Ask" action={askDecision} hidden={{ projectId }}>
      <Field label="Question"><div className="input-with-icon"><IconPicker name="icon" defaultValue="question" label="Icon" /><input className="input" name="title" required maxLength={120} placeholder="Pick a grout color for the kitchen tile" /></div></Field>
      <Field label="Options" hint="Separate with commas."><input className="input" name="options" required placeholder="Bright white, Warm grey, Charcoal" /></Field>
      <div className="field-row">
        <Field label="Blocks phase">
          <Select name="blocksPhaseId" defaultValue="" aria-label="Blocks phase" options={[{ value: "", label: "Nothing" }, ...phases.map((p) => ({ value: p.id, label: p.name }))]} />
        </Field>
        <Field label="Needed by"><DatePicker name="dueOn" placeholder="Any time" aria-label="Needed by" /></Field>
      </div>
    </FormDialog>
  );
}

export function AddCostDialog({ projectId }: Base) {
  return (
    <FormDialog trigger={<><IconReceipt className="ti" size={14} aria-hidden />Add cost</>} triggerClassName="btn btn--ghost btn--sm" title="Add a job cost" description="Only you see costs and receipts. They never appear on the client link." submitLabel="Add cost" action={addCost} hidden={{ projectId }}>
      <div className="field-row">
        <Field label="Type">
          <Select name="kind" defaultValue="materials" aria-label="Type" options={COST_KINDS} />
        </Field>
        <Field label="Amount ($)"><input className="input num" name="amount" inputMode="decimal" required placeholder="1,284.50" /></Field>
      </div>
      <div className="field-row">
        <Field label="Vendor"><input className="input" name="vendor" maxLength={80} placeholder="Home Depot" /></Field>
        <Field label="Date"><DatePicker name="incurredOn" placeholder="Today" aria-label="Date" /></Field>
      </div>
      <Field label="Note"><input className="input" name="note" maxLength={200} /></Field>
    </FormDialog>
  );
}

export function AddNoteDialog({ projectId }: Base) {
  return (
    <FormDialog trigger={<><IconNote className="ti" size={14} aria-hidden />Add note</>} triggerClassName="btn btn--ghost btn--sm" title="Internal note" description="Only your team sees notes." submitLabel="Save note" action={addNote} hidden={{ projectId }}>
      <Field label="Note"><textarea className="input" name="body" required maxLength={1000} placeholder="Client works from home Tue/Thu, keep saw work to mornings." /></Field>
    </FormDialog>
  );
}

export function RecordPaymentDialog({ projectId }: Base) {
  return (
    <FormDialog trigger={<>Record payment</>} triggerClassName="btn btn--outline btn--sm" title="Record a payment" submitLabel="Record" action={recordPayment} hidden={{ projectId }}>
      <Field label="For"><input className="input" name="label" required maxLength={80} placeholder="Deposit" /></Field>
      <div className="field-row">
        <Field label="Amount ($)"><input className="input num" name="amount" inputMode="decimal" required /></Field>
        <Field label="Received"><DatePicker name="receivedOn" placeholder="Today" aria-label="Received" /></Field>
      </div>
    </FormDialog>
  );
}

