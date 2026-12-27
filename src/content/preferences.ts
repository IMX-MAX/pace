/** Workspace switches stored in organizations.prefs. Missing keys use `on`. */
export const PREFS = [
  { key: "messages", label: "Client messaging", hint: "Message threads on jobs and the chat on client links", on: true },
  { key: "photos", label: "Progress photos", hint: "The Photos tab and photos on client links", on: true },
  { key: "decisions", label: "Client decisions", hint: "Ask clients to pick finishes and options", on: true },
  { key: "costs", label: "Costs and receipts", hint: "Private job costs, receipts and margin", on: true },
  { key: "clock", label: "Time clock", hint: "Your crew clocks in from their phones, and hours count toward each job's cost", on: true },
  { key: "liveUpdates", label: "Live updates", hint: "Pages refresh on their own when something changes", on: true },
  { key: "weekends", label: "Work weekends", hint: "Turn off to shade Saturdays and Sundays on the schedule", on: true },
  { key: "clientNotes", label: "Tell clients what happened", hint: "When you message them, get their payment or finish the job", on: true, email: true },
  { key: "clientReminders", label: "Remind clients", hint: "Before a bill is due, if it's late, and before work starts", on: true, email: true },
  { key: "clientWeekly", label: "Friday update to clients", hint: "New photos and shared daily logs. Skipped on quiet weeks", on: true, email: true },
  { key: "ownerEmails", label: "Emails to you", hint: "Your week on Mondays, and quotes nobody has answered", on: true, email: true },
] as const satisfies readonly { key: string; label: string; hint: string; on: boolean; email?: true }[];

export const isEmailPref = (p: (typeof PREFS)[number]) => "email" in p;

export type PrefKey = (typeof PREFS)[number]["key"];
export type Prefs = Record<PrefKey, boolean>;

export function readPrefs(raw: Record<string, unknown> | null | undefined): Prefs {
  return Object.fromEntries(PREFS.map((p) => [p.key, typeof raw?.[p.key] === "boolean" ? (raw[p.key] as boolean) : p.on])) as Prefs;
}
