/** Workspace switches stored in organizations.prefs. Missing keys use `on`. */
export const PREFS = [
  { key: "messages", label: "Client messaging", hint: "Message threads on jobs and the chat on client links", on: true },
  { key: "photos", label: "Progress photos", hint: "The Photos tab and photos on client links", on: true },
  { key: "decisions", label: "Client decisions", hint: "Ask clients to pick finishes and options", on: true },
  { key: "costs", label: "Costs and receipts", hint: "Private job costs, receipts and margin", on: true },
  { key: "assistant", label: "Assistant", hint: "The AI assistant button in the bottom corner", on: true },
  { key: "liveUpdates", label: "Live updates", hint: "Pages refresh on their own when something changes", on: true },
  { key: "weekends", label: "Show weekends on the schedule", hint: "Turn off to dim Saturdays and Sundays", on: true },
] as const;

export type PrefKey = (typeof PREFS)[number]["key"];
export type Prefs = Record<PrefKey, boolean>;

export function readPrefs(raw: Record<string, unknown> | null | undefined): Prefs {
  return Object.fromEntries(PREFS.map((p) => [p.key, typeof raw?.[p.key] === "boolean" ? (raw[p.key] as boolean) : p.on])) as Prefs;
}
