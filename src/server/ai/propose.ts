import "server-only";
import { randomUUID } from "node:crypto";
import type { Proposal } from "@/content/assistant";
import { PROJECT_STATUSES, STATUS_LABEL, type ProjectStatus } from "@/content/project-status";
import { WEATHER } from "@/content/worksite";
import { addDays, fmtDay, todayString } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { Job } from "@/server/queries/org";
import { UserError } from "@/server/result";
import { jobRef, phaseRef } from "./record";

type Args = Record<string, unknown>;
type Phase = Job["phases"][number];

const str = { type: "string" } as const;
const num = { type: "number" } as const;
const JOB = { type: "string", description: "Job, like J1" };
const PHASE = { type: "string", description: "Phase, like J1P2" };
const DATE = { type: "string", description: "YYYY-MM-DD" };
const LINES = {
  type: "array",
  items: { type: "object", properties: { description: str, quantity: num, unit: { type: "string", description: 'sq ft, lf, ft, hr, day, sheet, or ""' }, unit_price: { type: ["number", "null"], description: "Dollars each. null when no price was given: never guess." } }, required: ["description", "quantity"] },
};
const fn = (name: string, description: string, properties: Record<string, unknown>, required: string[]) => ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });

export const READ_TOOL = fn("read_job", "Read one job in full: quote lines, costs, invoices, notes, daily logs and messages. Use it when the summary doesn't hold the answer.", { job: JOB }, ["job"]);

/** Each of these only shows the contractor a card to approve or decline. */
export const PROPOSE_TOOLS = [
  fn("send_change_order", "Propose a change order for the client to approve. Only once the job's quote is approved.", { job: JOB, title: { type: "string", description: "The work, short" }, details: str, price: { type: "number", description: "Dollars before tax, negative for a credit" }, days: { type: "integer", description: "Days added to the finish, 0 if none" } }, ["job", "title", "price", "days"]),
  fn("add_todo", "Propose a private to-do, or a punch list item left to fix before handover.", { job: JOB, title: str, due: DATE, punch: { type: "boolean" } }, ["job", "title"]),
  fn("log_day", "Propose a daily log. It stays private until the contractor shares it.", { job: JOB, day: DATE, crew: { type: "integer" }, weather: { type: "string", enum: [...WEATHER] }, work: { type: "string", description: "What got done" }, delays: str }, ["job", "work"]),
  fn("move_schedule", "Propose moving a phase and every unfinished phase after it by some days. Negative is earlier.", { phase: PHASE, days: { type: "integer" } }, ["phase", "days"]),
  fn("set_phase_status", "Propose a new status for a phase.", { phase: PHASE, status: { type: "string", enum: ["todo", "next", "active", "done"] } }, ["phase", "status"]),
  fn("add_phase", "Propose a new phase on a job's schedule.", { job: JOB, name: str, starts: DATE, ends: DATE }, ["job", "name", "starts", "ends"]),
  fn("set_job_status", "Propose a new status for a whole job.", { job: JOB, status: { type: "string", enum: [...PROJECT_STATUSES] } }, ["job", "status"]),
  fn("message_client", "Propose a message to the job's client, written as the contractor. It shows on the client's link.", { job: JOB, message: str }, ["job", "message"]),
  fn("add_quote_lines", "Propose lines for a quote that is still a draft.", { job: JOB, section: { type: "string", description: "Section name" }, lines: LINES }, ["job", "section", "lines"]),
  fn("start_job", "Propose a new job with a draft quote. Ask for the client's name and the work first if they weren't given.", { client: { type: "string", description: "Client's full name" }, name: { type: "string", description: "Job name, like Main bath" }, address: str, section: { type: "string", description: "Quote section name" }, lines: LINES }, ["client", "name", "lines"]),
];

const STATUS = { todo: "Not started", next: "Up next", active: "In progress", done: "Done" } as const;
const text = (v: unknown, max: number) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");
const whole = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const plural = (n: number, one: string) => `${n} ${one}${Math.abs(n) === 1 ? "" : "s"}`;

export type QuoteLine = { description: string; quantity: number; unit: string; unitPriceCents: number };
export function quoteLines(raw: unknown): QuoteLine[] {
  return (Array.isArray(raw) ? raw : [])
    .slice(0, 60)
    .map((l: Args) => ({
      description: text(l?.description, 200),
      quantity: Number(l?.quantity) > 0 ? Math.min(1_000_000, Math.round(Number(l.quantity) * 100) / 100) : 1,
      unit: text(l?.unit, 16),
      unitPriceCents: Number(l?.unit_price) > 0 ? Math.min(100_000_000, Math.round(Number(l.unit_price) * 100)) : 0,
    }))
    .filter((l) => l.description);
}

export function findJob(jobs: Job[], ref: unknown): { job: Job; ref: string } {
  const i = jobs.findIndex((_, n) => jobRef(n) === String(ref).trim().toUpperCase());
  if (i < 0) throw new UserError(`There is no job ${String(ref)}. Use a job name from the list, like J1.`);
  return { job: jobs[i], ref: jobRef(i) };
}
function findPhase(jobs: Job[], ref: unknown): { job: Job; phase: Phase } {
  const key = String(ref).trim().toUpperCase();
  for (const [n, job] of jobs.entries()) {
    const phase = job.phases.find((_, i) => phaseRef(n, i) === key);
    if (phase) return { job, phase };
  }
  throw new UserError(`There is no phase ${String(ref)}. Use one from the list, like J1P2.`);
}

/** Turns a tool call into the card the contractor sees, and the exact action that runs if they approve. */
export function toProposal(tool: string, a: Args, jobs: Job[], opts: { messages: boolean }): Proposal {
  const card = (p: Omit<Proposal, "id" | "job" | "run"> & { job?: string }, args: Args, job?: Job): Proposal => ({ id: randomUUID(), job: job ? `${job.project.name}${job.client ? ` · ${job.client.name}` : ""}` : (p.job ?? ""), title: p.title, lines: p.lines.filter((l) => l.to), clientSees: p.clientSees, run: { tool, args } });
  const need = (v: string, what: string) => {
    if (!v) throw new UserError(`Say ${what}.`);
    return v;
  };
  const priced = (lines: QuoteLine[]) => {
    if (!lines.length) throw new UserError("Give at least one line with a description.");
    return lines.map((l) => ({ label: l.description, to: `${l.quantity}${l.unit ? ` ${l.unit}` : ""} × ${l.unitPriceCents ? cents(l.unitPriceCents) : "needs a price"}` }));
  };
  const raw = (lines: QuoteLine[]) => lines.map((l) => ({ description: l.description, quantity: l.quantity, unit: l.unit, unit_price: l.unitPriceCents / 100 }));

  switch (tool) {
    case "send_change_order": {
      const { job } = findJob(jobs, a.job);
      if (job.quote?.status !== "approved") throw new UserError("Changes start once the client approves the quote. Until then, edit the quote itself.");
      if (job.finalBill) throw new UserError("The final bill is already out, so the total can't change anymore.");
      const title = need(text(a.title, 120), "what the work is");
      const details = text(a.details, 600);
      const price = Math.round(Number(a.price) * 100);
      if (!Number.isFinite(price)) throw new UserError("Say the price in dollars.");
      const days = Math.max(-60, Math.min(120, whole(a.days)));
      const finish = job.project.finishesOn;
      return card({ title: "Send a change order", lines: [{ label: "Work", to: title }, { label: "Details", to: details }, { label: "Price", to: `${cents(price, { sign: true })}${job.quote.taxRateBps ? " before tax" : ""}` }, days && finish ? { label: "Finish date", from: fmtDay(finish), to: fmtDay(addDays(finish, days)) } : { label: "Schedule", to: days ? `${days > 0 ? "+" : ""}${plural(days, "day")}` : "No change" }], clientSees: "Your client gets this on their link to approve." }, { projectId: job.project.id, title, details, price: price / 100, days }, job);
    }
    case "add_todo": {
      const { job } = findJob(jobs, a.job);
      const title = need(text(a.title, 160), "what needs doing");
      const due = isDay(a.due) ? a.due : null;
      return card({ title: a.punch === true ? "Add to the punch list" : "Add a to-do", lines: [{ label: "To do", to: title }, { label: "Due", to: due ? fmtDay(due) : "" }] }, { projectId: job.project.id, title, due, punch: a.punch === true }, job);
    }
    case "log_day": {
      const { job } = findJob(jobs, a.job);
      const day = isDay(a.day) ? a.day : todayString();
      if (day > todayString()) throw new UserError("A log is for a day that has happened.");
      const work = need(text(a.work, 1200), "what got done");
      const delays = text(a.delays, 400);
      const crew = Math.max(0, Math.min(99, whole(a.crew)));
      const weather = (WEATHER as readonly string[]).includes(String(a.weather)) ? String(a.weather) : "";
      return card({ title: "Save a daily log", lines: [{ label: "Day", to: fmtDay(day) }, { label: "Crew", to: crew ? String(crew) : "" }, { label: "Weather", to: weather }, { label: "Done", to: work }, { label: "Delays", to: delays }] }, { projectId: job.project.id, day, crew, weather, work, delays }, job);
    }
    case "move_schedule": {
      const { job, phase } = findPhase(jobs, a.phase);
      const days = Math.max(-365, Math.min(365, whole(a.days)));
      if (!days) throw new UserError("Say how many days to move.");
      if (!phase.startsOn || !phase.endsOn) throw new UserError("That phase has no dates yet.");
      const moving = job.phases.filter((p) => p.startsOn && p.endsOn && (p.id === phase.id || (p.status !== "done" && p.startsOn >= phase.startsOn!)));
      return card({ title: `Move the schedule ${plural(Math.abs(days), "day")} ${days > 0 ? "later" : "earlier"}`, lines: moving.map((p) => ({ label: p.name, from: fmtDay(p.startsOn), to: fmtDay(addDays(p.startsOn!, days)) })), clientSees: "Your client sees the new dates on their link." }, { phaseId: phase.id, days }, job);
    }
    case "set_phase_status": {
      const { job, phase } = findPhase(jobs, a.phase);
      const status = a.status as keyof typeof STATUS;
      if (!(status in STATUS)) throw new UserError("Use todo, next, active or done.");
      if (status === phase.status) throw new UserError(`${phase.name} is already ${STATUS[status].toLowerCase()}.`);
      return card({ title: `Mark a phase ${STATUS[status].toLowerCase()}`, lines: [{ label: phase.name, from: STATUS[phase.status], to: STATUS[status] }], clientSees: "Your client sees this on their link." }, { phaseId: phase.id, status }, job);
    }
    case "add_phase": {
      const { job } = findJob(jobs, a.job);
      const name = need(text(a.name, 80), "the phase's name");
      if (!isDay(a.starts) || !isDay(a.ends) || a.ends < a.starts) throw new UserError("Give a start and an end date, in order.");
      return card({ title: "Add a phase", lines: [{ label: "Phase", to: name }, { label: "Starts", to: fmtDay(a.starts) }, { label: "Ends", to: fmtDay(a.ends) }], clientSees: "Your client sees it on their schedule." }, { projectId: job.project.id, name, startsOn: a.starts, endsOn: a.ends }, job);
    }
    case "set_job_status": {
      const { job } = findJob(jobs, a.job);
      const status = a.status as ProjectStatus;
      if (!PROJECT_STATUSES.includes(status)) throw new UserError("That isn't a job status.");
      if (status === job.project.status) throw new UserError(`That job is already ${STATUS_LABEL[status].toLowerCase()}.`);
      return card({ title: "Change the job's status", lines: [{ label: "Status", from: STATUS_LABEL[job.project.status], to: STATUS_LABEL[status] }] }, { projectId: job.project.id, status }, job);
    }
    case "message_client": {
      if (!opts.messages) throw new UserError("Client messaging is turned off in this workspace.");
      const { job } = findJob(jobs, a.job);
      if (!job.client) throw new UserError("That job has no client yet.");
      const body = need(text(a.message, 2000), "what to send");
      return card({ title: `Message ${job.client.name.split(" ")[0]}`, lines: [{ label: "Message", to: body }], clientSees: "This goes to your client as a message from you." }, { projectId: job.project.id, body }, job);
    }
    case "add_quote_lines": {
      const { job } = findJob(jobs, a.job);
      if (job.quote?.status !== "draft") throw new UserError("That quote isn't a draft anymore. Propose a change order if it's approved.");
      const lines = quoteLines(a.lines);
      return card({ title: `Add ${plural(lines.length, "line")} to ${job.quote.number}`, lines: priced(lines) }, { projectId: job.project.id, section: text(a.section, 80) || "Scope", lines: raw(lines) }, job);
    }
    case "start_job": {
      const client = need(text(a.client, 80), "who the client is");
      const name = need(text(a.name, 80), "what to call the job");
      const address = text(a.address, 160);
      const lines = quoteLines(a.lines);
      const known = jobs.find((j) => j.client?.name.toLowerCase() === client.toLowerCase())?.client;
      return card({ title: "Start a job with a draft quote", job: `${name} · ${client}`, lines: [{ label: "Client", to: known ? known.name : `${client} (new)` }, { label: "Address", to: address }, ...priced(lines)] }, { client, clientId: known?.id ?? null, name, address, section: text(a.section, 80) || "Scope", lines: raw(lines) });
    }
  }
  throw new UserError("There is no such action.");
}
