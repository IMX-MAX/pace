"use client";

import { useState } from "react";
import { saveBudgets, setCostSection } from "@/app/actions/budgets";
import { deleteLog, saveLog, shareLog } from "@/app/actions/logs";
import { billCustom, billMilestone, cancelInvoice, markInvoicePaid, undoInvoicePaid } from "@/app/actions/progress";
import { askSelection, withdrawSelection } from "@/app/actions/selections";
import { ActionButton } from "@/components/app/action-button";
import { Field, FormDialog } from "@/components/app/form-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { Stepper } from "@/components/ui/stepper";
import { useRunAction } from "@/components/ui/use-run-action";
import { WEATHER } from "@/content/worksite";
import { IconEdit, IconEye, IconEyeOff, IconNote, IconPalette, IconPlus, IconReceipt, IconRuler2, IconTrash, IconX } from "@/lib/icons";
import type { LogItem } from "./money";

/* -- Invoices --------------------------------------------------------------- */

export const BillMilestone = ({ projectId, id, label, amount, first }: { projectId: string; id: string; label: string; amount: string; first: string }) => (
  <ActionButton run={() => billMilestone(projectId, id)} className="btn btn--outline btn--sm" pendingLabel="Sending…" confirm={{ title: `Bill ${amount} for "${label}"?`, body: `${first} sees the invoice on their link right away. It's due in 7 days.`, confirmLabel: "Send invoice", tone: "good" }}>
    Bill this
  </ActionButton>
);

export const InvoiceActions = ({ id, state }: { id: string; state: "sent" | "late" | "paid" }) =>
  state === "paid" ? (
    <ActionButton run={() => undoInvoicePaid(id)} className="btn btn--ghost btn--sm" confirm={{ title: "Mark this unpaid?", body: "The payment comes off the job.", confirmLabel: "Mark unpaid" }}>Undo</ActionButton>
  ) : (
    <>
      <ActionButton run={() => markInvoicePaid(id)} className="btn btn--outline btn--sm" pendingLabel="Saving…">Mark paid</ActionButton>
      <ActionButton run={() => cancelInvoice(id)} className="icon-btn" label="Take back invoice" confirm={{ title: "Take this invoice back?", body: "It comes off the client link. You can bill it again later.", confirmLabel: "Take back", tone: "danger" }}><IconX className="ti" size={14} aria-hidden /></ActionButton>
    </>
  );

export function BillCustomDialog({ projectId, first }: { projectId: string; first: string }) {
  return (
    <FormDialog trigger={<><IconReceipt className="ti" size={14} aria-hidden />Bill an amount</>} triggerClassName="btn btn--outline btn--sm" title="Bill part of the job" description={`${first} sees this invoice on their link. It counts toward the agreed total, so the final bill only asks for the rest.`} submitLabel="Send invoice" action={billCustom} hidden={{ projectId }}>
      <Field label="For"><input className="input" name="label" required maxLength={80} placeholder="Cabinets delivered" /></Field>
      <div className="field-row">
        <Field label="Amount ($)" hint="Tax included."><input className="input num" name="amount" inputMode="decimal" required /></Field>
        <Field label="Due"><DatePicker name="dueOn" placeholder="In 7 days" aria-label="Due" /></Field>
      </div>
    </FormDialog>
  );
}

/* -- Budget ------------------------------------------------------------------ */

export function BudgetDialog({ projectId, sections }: { projectId: string; sections: { id: string; title: string; price: string; budget: string }[] }) {
  return (
    <FormDialog trigger={<><IconRuler2 className="ti" size={14} aria-hidden />{sections.some((s) => s.budget) ? "Edit budget" : "Set a budget"}</>} triggerClassName="btn btn--outline btn--sm" title="What you plan to spend" description="Your own cost for each section, before markup. Only your team sees this." submitLabel="Save budget" action={saveBudgets} hidden={{ projectId }} width={480}>
      <div className="budget-form">
        {sections.map((s) => (
          <label key={`${s.id}-${s.budget}`}>
            <span className="truncate">{s.title}</span>
            <span className="t-caption muted num">quoted {s.price}</span>
            <input className="input num" name={`budget-${s.id}`} inputMode="decimal" defaultValue={s.budget} placeholder="0" aria-label={`Budget for ${s.title}`} />
          </label>
        ))}
      </div>
    </FormDialog>
  );
}

export function CostSection({ costId, value, sections }: { costId: string; value: string | null; sections: { id: string; title: string }[] }) {
  const [picked, setPicked] = useState(value ?? "");
  const run = useRunAction();
  return (
    <Select
      className="cost-section"
      aria-label="Section this was spent on"
      value={picked}
      onChange={(v) => {
        setPicked(v);
        void run(() => setCostSection(costId, v || null)).then((ok) => ok || setPicked(value ?? ""));
      }}
      options={[{ value: "", label: "No section" }, ...sections.map((s) => ({ value: s.id, label: s.title }))]}
    />
  );
}

/* -- Daily log ---------------------------------------------------------------- */

export function LogDialog({ projectId, today, first, log }: { projectId: string; today: string; first: string; log?: LogItem }) {
  return (
    <FormDialog
      trigger={log ? <IconEdit className="ti" size={14} aria-label="Edit log" /> : <><IconNote className="ti" size={14} aria-hidden />Log a day</>}
      triggerClassName={log ? "icon-btn" : "btn btn--outline btn--sm"}
      title={log ? "Edit this day" : "Log a day on site"}
      description="Who was there, what got done and what got in the way. Photos posted that day show up beside it."
      submitLabel="Save log"
      action={saveLog}
      hidden={{ projectId, ...(log ? { logId: log.id } : {}) }}
      width={480}
    >
      <Field label="What got done"><textarea className="input" name="work" required maxLength={1200} rows={4} defaultValue={log?.work} placeholder="Set the uppers and levelled the window wall." /></Field>
      <div className="field-row">
        <Field label="Day"><DatePicker name="day" defaultValue={log?.day ?? today} aria-label="Day" /></Field>
        <Field label="Weather"><Select name="weather" defaultValue={log?.weather ?? ""} aria-label="Weather" options={[{ value: "", label: "Not noted" }, ...WEATHER.map((w) => ({ value: w, label: w }))]} /></Field>
      </div>
      <Field label="People on site"><Stepper name="crew" min={0} max={99} defaultValue={log?.crew ?? 2} unit="people" aria-label="People on site" /></Field>
      <Field label="Delays" hint="Leave empty if the day went to plan."><input className="input" name="delays" maxLength={400} defaultValue={log?.delays ?? ""} placeholder="Countertop delivery moved to Thursday" /></Field>
      <label className="share-row"><span><b>Share with {first}</b><span className="t-caption muted">They see everything written here.</span></span><input type="checkbox" className="switch-input" name="shared" defaultChecked={log?.shared ?? false} /></label>
    </FormDialog>
  );
}

export const LogTools = ({ log }: { log: LogItem }) => (
  <>
    <ActionButton run={() => shareLog(log.id, !log.shared)} className="icon-btn" label={log.shared ? "Hide from client" : "Share with client"}>{log.shared ? <IconEyeOff className="ti" size={14} aria-hidden /> : <IconEye className="ti" size={14} aria-hidden />}</ActionButton>
    <ActionButton run={() => deleteLog(log.id)} className="icon-btn" label="Delete log" success="Log deleted" confirm={{ title: "Delete this day's log?", body: "This can't be undone.", confirmLabel: "Delete", tone: "danger" }}><IconTrash className="ti" size={14} aria-hidden /></ActionButton>
  </>
);

/* -- Selections ---------------------------------------------------------------- */

export function AskSelectionDialog({ projectId, first }: { projectId: string; first: string }) {
  const [rows, setRows] = useState([0, 1]);
  return (
    <FormDialog
      trigger={<><IconPalette className="ti" size={14} aria-hidden />New selection</>}
      triggerClassName="btn btn--outline btn--sm"
      title="Let the client pick a finish"
      description={`The allowance is what the quote already covers. If ${first} picks something above or below it, Pace sends the difference as a change to approve.`}
      submitLabel={`Send to ${first}`}
      action={askSelection}
      hidden={{ projectId }}
      width={480}
      onDone={(r) => r.ok && setRows([Date.now(), Date.now() + 1])}
    >
      <Field label="What they're picking"><input className="input" name="title" required maxLength={100} placeholder="Backsplash tile" /></Field>
      <div className="field-row">
        <Field label="Allowance ($)" hint="Before tax."><input className="input num" name="allowance" inputMode="decimal" required placeholder="1200" /></Field>
        <Field label="Needed by"><DatePicker name="dueOn" placeholder="Any time" aria-label="Needed by" /></Field>
      </div>
      <Field label="Details"><input className="input" name="detail" maxLength={400} placeholder="Optional. Supply and install, 58 sq ft." /></Field>
      <div className="opts">
        <span className="field__label">Options and their full price</span>
        {rows.map((k, i) => (
          <div key={k} className="opts__row">
            <input className="input" name="optionName" maxLength={80} placeholder={["White subway", "Handmade zellige"][i] ?? "Another option"} aria-label={`Option ${i + 1}`} />
            <input className="input num" name="optionPrice" inputMode="decimal" placeholder={["1200", "1850"][i] ?? "0"} aria-label={`Price of option ${i + 1}`} />
            <button type="button" className="icon-btn" aria-label={`Remove option ${i + 1}`} disabled={rows.length <= 2} onClick={() => setRows((r) => r.filter((x) => x !== k))}><IconX className="ti" size={14} aria-hidden /></button>
          </div>
        ))}
        {rows.length < 6 && <button type="button" className="btn btn--ghost btn--sm self-start" onClick={() => setRows((r) => [...r, Math.max(...r) + 1])}><IconPlus className="ti" size={14} aria-hidden />Add option</button>}
      </div>
    </FormDialog>
  );
}

export const WithdrawSelection = ({ id }: { id: string }) => (
  <ActionButton run={() => withdrawSelection(id)} className="btn btn--ghost btn--sm" success="Selection withdrawn" confirm={{ title: "Withdraw this selection?", body: "Your client won't see it anymore.", confirmLabel: "Withdraw", tone: "danger" }}>Withdraw</ActionButton>
);
