"use server";

import type { ProposalRun } from "@/content/assistant";
import type { ProjectStatus } from "@/content/project-status";
import { quoteLines } from "@/server/ai/propose";
import { loadQuote } from "@/server/queries/project";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { projectForAction } from "@/server/session";
import { sendChange } from "./changes";
import { saveLog } from "./logs";
import { sendContractorMessage } from "./messages";
import { setProjectStatus, startJob } from "./projects";
import { saveQuote } from "./quotes";
import { createPhase, type PhaseStatus, setPhaseStatus, shiftPhases } from "./schedule";
import { addTodo } from "./todos";

const form = (fields: Record<string, unknown>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== null && v !== undefined) f.set(k, String(v));
  return f;
};

/** Runs what the contractor just approved. Every path goes through the same action the app's own buttons use,
    so who may do it and what is allowed are checked there, not trusted from the card. */
export async function runProposal(run: ProposalRun): Promise<ActionResult<unknown>> {
  const a = (run?.args ?? {}) as Record<string, never>;
  switch (run?.tool) {
    case "send_change_order":
      return sendChange(null, form({ projectId: a.projectId, title: a.title, description: a.details, amount: a.price, days: a.days }));
    case "add_todo":
      return addTodo(a.projectId, { title: a.title, dueOn: a.due, punch: a.punch, assigneeId: null });
    case "log_day":
      return saveLog(null, form({ projectId: a.projectId, day: a.day, crew: a.crew, weather: a.weather, work: a.work, delays: a.delays }));
    case "move_schedule":
      return shiftPhases(a.phaseId, a.days);
    case "set_phase_status":
      return setPhaseStatus(a.phaseId, a.status as PhaseStatus);
    case "add_phase":
      return createPhase(a.projectId, { name: String(a.name ?? ""), startsOn: String(a.startsOn ?? ""), endsOn: String(a.endsOn ?? "") });
    case "set_job_status":
      return setProjectStatus(a.projectId, a.status as ProjectStatus);
    case "message_client":
      return sendContractorMessage(a.projectId, a.body);
    case "add_quote_lines":
      return addLines(String(a.projectId ?? ""), String(a.section ?? ""), a.lines);
    case "start_job":
      return startJob(form({ clientId: a.clientId, clientName: a.client, name: a.name, address: a.address, section: a.section, lines: JSON.stringify(a.lines ?? []) }));
  }
  return { ok: false, error: "That suggestion can't be run anymore. Ask again." };
}

async function addLines(projectId: string, section: string, lines: unknown): Promise<ActionResult<unknown>> {
  const draft = await attempt("addLines", async () => {
    const { project } = await projectForAction(projectId);
    const quote = await loadQuote(project.id);
    if (quote?.status !== "draft") throw new UserError("That quote isn't a draft anymore.");
    const added = quoteLines(lines);
    if (!added.length) throw new UserError("There were no lines to add.");
    const sections = quote.sections.map((s) => ({ title: s.title, icon: s.icon ?? "", items: s.items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unit: i.unit ?? "", unitPriceCents: i.unitPriceCents })) }));
    const title = section.trim().slice(0, 80) || "Scope";
    const into = sections.find((s) => s.title.toLowerCase() === title.toLowerCase());
    if (into) into.items.push(...added);
    else sections.push({ title, icon: "", items: added });
    return { id: quote.id, draft: { taxRateBps: quote.taxRateBps, showUnitPrices: quote.showUnitPrices, allowLinkApproval: quote.allowLinkApproval, sections } };
  });
  return draft.ok ? saveQuote(draft.data.id, draft.data.draft) : draft;
}
