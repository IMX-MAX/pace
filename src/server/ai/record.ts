import "server-only";
import { desc, eq } from "drizzle-orm";
import { STATUS_LABEL } from "@/content/project-status";
import type { Prefs } from "@/content/preferences";
import { getDb, schema } from "@/db";
import { dayInZone } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { Job } from "@/server/queries/org";
import { loadLogs, loadPrivateRecord, loadSharedRecord } from "@/server/queries/project";

/* The contractor's records as plain text for the model. Jobs and phases go by short names (J1, J1P2),
   so it never handles a real id and can only point at what this workspace owns. */

const MOST_JOBS = 60;
const list = (label: string, items: string[]) => (items.length ? `\n  ${label}: ${items.join("; ")}` : "");
const PHASE = { todo: "not started", next: "up next", active: "in progress", done: "done" } as const;

export const jobRef = (i: number) => `J${i + 1}`;
export const phaseRef = (job: number, i: number) => `${jobRef(job)}P${i + 1}`;

/** Every job in a few lines each. */
export function jobsText(jobs: Job[]) {
  if (!jobs.length) return "No jobs yet.";
  const text = jobs.slice(0, MOST_JOBS).map((j, n) => {
    const { project: p, quote: q } = j;
    return (
      `${jobRef(n)} "${p.name}" for ${j.client?.name ?? "no client"}${p.address ? `, ${p.address}` : ""}. ${STATUS_LABEL[p.status]}, ${j.progress}% done. Starts ${p.startsOn ?? "not set"}, finishes ${p.finishesOn ?? "not set"}.` +
      (q ? `\n  Quote ${q.number}: ${q.status}, ${cents(q.total)}${q.taxRateBps ? " with tax" : ""}${q.sentAt ? `, sent ${dayInZone(q.sentAt)}` : ""}${q.viewedAt ? `, opened ${dayInZone(q.viewedAt)}` : ""}${q.approvedAt ? `, approved ${dayInZone(q.approvedAt)}` : ""}` : "") +
      list("Phases", j.phases.map((ph, i) => `${phaseRef(n, i)} ${ph.name} (${PHASE[ph.status]}, ${ph.startsOn ?? "?"} to ${ph.endsOn ?? "?"})`)) +
      list("Changes", j.changes.map((c) => `CO-${c.number} ${c.title} ${cents(c.amountCents)}, ${c.scheduleDays} days, ${c.status === "pending" ? `waiting on the client since ${dayInZone(c.createdAt)}` : c.status}`)) +
      list("Waiting on the client to decide", [...j.openDecisions, ...j.openSelections].map((d) => d.title)) +
      list("Open to-dos", j.openTodos.slice(0, 12).map((t) => `${t.title}${t.dueOn ? ` (due ${t.dueOn})` : ""}${t.punch ? " [punch list]" : ""}`)) +
      `\n  Money: ${cents(j.paid)} received so far` +
      (j.finalBill ? `. Final bill ${j.finalBill.number} sent, ${cents(j.finalBill.total)}${j.finalBill.taxed ? " with tax" : ""}, ${j.finalBill.left ? `${cents(j.finalBill.left)} still owed` : "paid in full"}` : ". Final bill not sent") +
      list("Unpaid invoices", j.unpaid.map((i) => `${i.number} ${i.label} ${cents(i.amountCents)}, due ${i.dueOn ?? "on receipt"}`)) +
      (p.status === "active" ? `\n  Today's log: ${j.loggedToday ? "written" : "not written yet"}` : "")
    );
  });
  const more = jobs.length - MOST_JOBS;
  return text.join("\n") + (more > 0 ? `\n${more} older jobs aren't listed.` : "");
}

/** Everything on one job that the summary leaves out. */
export async function jobText(job: Job, ref: string, prefs: Prefs) {
  const [r, mine, logs, chat] = await Promise.all([
    loadSharedRecord(job.project.id),
    loadPrivateRecord(job.project.id),
    loadLogs(job.project.id, { sharedOnly: false }),
    getDb().select({ author: schema.messages.author, body: schema.messages.body, at: schema.messages.createdAt }).from(schema.messages).where(eq(schema.messages.projectId, job.project.id)).orderBy(desc(schema.messages.createdAt)).limit(12),
  ]);
  if (!r) return `${ref} no longer exists.`;
  const c = r.client;
  return [
    `${ref} "${job.project.name}" in full`,
    c && `Client: ${c.name}, ${c.email ?? "no email"}, ${c.phone ?? "no phone"}`,
    r.quote && `Quote lines:\n${r.quote.sections.map((s) => `- ${s.title}: ${s.items.map((i) => `${i.description} ${Number(i.quantity)}${i.unit ? ` ${i.unit}` : ""} at ${cents(i.unitPriceCents)}`).join("; ") || "empty"}`).join("\n")}`,
    r.changes.length && `Changes: ${r.changes.map((x) => `CO-${x.number} ${x.title}: ${x.description ?? "no details"} (${x.status})`).join("; ")}`,
    prefs.decisions && r.decisions.length && `Decisions: ${r.decisions.map((d) => `${d.title}: ${d.decidedAt ? "answered" : "not answered"}`).join("; ")}`,
    r.payments.length && `Payments received: ${r.payments.map((p) => `${cents(p.amountCents)} on ${p.receivedOn}`).join("; ")}`,
    r.progressInvoices.length && `Invoices: ${r.progressInvoices.map((i) => `${i.number} ${i.label} ${cents(i.amountCents)}, ${i.status}`).join("; ")}`,
    prefs.costs && `Private costs so far: ${cents(mine.spent)}${mine.costs.length ? ` (${mine.costs.filter((x) => !x.timeEntryId).slice(0, 25).map((x) => `${x.vendor ?? x.kind} ${cents(x.amountCents)}`).join("; ")})` : ""}`,
    mine.notes.length && `Private notes: ${mine.notes.slice(0, 8).map((n) => `${n.title ? `${n.title}: ` : ""}${n.body.slice(0, 400)}`).join(" | ")}`,
    logs.length && `Daily logs: ${logs.slice(0, 10).map((l) => `${l.day}: ${l.work}${l.delays ? ` Delays: ${l.delays}` : ""}`).join(" | ")}`,
    prefs.messages && chat.length && `Latest messages: ${chat.reverse().map((m) => `${m.author} ${dayInZone(m.at)}: ${m.body.slice(0, 300)}`).join(" | ")}`,
  ]
    .filter(Boolean)
    .join("\n");
}
