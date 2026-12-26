/* What the assistant can say and propose. Nothing it proposes runs before the contractor approves it. */

/** The approved action, sent back to `runProposal`, which checks it all over again. */
export type ProposalRun = { tool: string; args: Record<string, unknown> };

export type Proposal = {
  id: string;
  title: string;
  job: string;
  /** What changes, line by line, before anyone approves. */
  lines: { label: string; from?: string; to: string }[];
  /** Said out loud when a client would see the result. */
  clientSees?: string;
  example?: boolean;
  run?: ProposalRun;
};

export type AssistantMessage = { id: number; from: "you" | "pace"; text: string; proposals?: Proposal[]; settled?: Record<string, "approved" | "declined">; failed?: boolean };
/** A turn as the server needs it: words, and what became of anything proposed. */
export type AssistantTurn = { from: "you" | "pace"; text: string };
export type AssistantReply = { text: string; proposals: Proposal[] };

export const SUGGESTIONS = {
  job: ["What's holding this job up?", "Write today's log from my notes", "Draft a change order", "Move the schedule back two days"],
  all: ["What needs me today?", "Which clients owe me an answer?", "Which invoices are overdue?", "Draft a quote for a new job"],
};

/** Stands in for the model on a workspace with no key. */
export const NOT_CONNECTED = "The assistant isn't connected yet, so I haven't read or changed anything. Once it is, you'll get the answer here.";

export const example = (id: number, job: string): AssistantMessage => ({
  id,
  from: "pace",
  text: "Ask about any job, or tell me what to change. I write it up first, and nothing happens until you approve it. Here's what that looks like:",
  proposals: [
    {
      id: "example",
      example: true,
      title: "Send a change order",
      job,
      lines: [
        { label: "Work", to: "Two extra island outlets" },
        { label: "Price", to: "+$420" },
        { label: "Finish date", from: "Dec 19", to: "Dec 20" },
      ],
      clientSees: "Your client gets this on their link to approve.",
    },
  ],
});
