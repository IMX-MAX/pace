import "server-only";
import { UserError } from "@/server/result";

const API = "https://api.mistral.ai/v1/chat/completions";
/** One model does everything: it reasons, reads photos and PDFs, and hears recordings. */
const MODEL = "mistral-5-flash";

export const aiReady = () => Boolean(process.env.MISTRAL_API_KEY);

export type Part =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: string }
  | { type: "document_url"; document_url: string }
  | { type: "input_audio"; input_audio: string };
export type ToolCall = { id: string; type?: "function"; function: { name: string; arguments: string } };
/** Replies can carry the model's thinking beside its text, and go back to it untouched. */
type ReplyContent = string | { type: string; text?: string }[] | null;
export type ChatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string | Part[] }
  | { role: "assistant"; content: ReplyContent; tool_calls?: ToolCall[] | null }
  | { role: "tool"; content: string; tool_call_id: string; name: string };
type Reply = { choices?: { message: { role: "assistant"; content: ReplyContent; tool_calls?: ToolCall[] | null } }[]; usage?: { prompt_audio_seconds?: number | null } };

const textOf = (c: ReplyContent) => (typeof c === "string" ? c : (c ?? []).filter((p) => p.type === "text").map((p) => p.text ?? "").join("")).trim();

export async function complete(messages: ChatMessage[], opts: { json?: boolean; tools?: unknown[] } = {}) {
  const key = process.env.MISTRAL_API_KEY;
  if (!key) throw new UserError("Pace's AI isn't connected yet.");
  const body = JSON.stringify({
    model: MODEL,
    messages,
    reasoning_effort: "low",
    ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    ...(opts.tools?.length ? { tools: opts.tools, tool_choice: "auto" } : {}),
  });
  const send = (ms: number) => fetch(API, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(ms) }).catch((e: unknown) => {
    console.error("[mistral] no answer", e);
    return null;
  });
  let res = await send(25_000);
  // Answers take about five seconds, but the odd request is dropped or never answered. A second try nearly always lands.
  if (!res || res.status >= 500) res = await send(45_000);
  if (!res?.ok) {
    if (res) console.error("[mistral]", res.status, (await res.text().catch(() => "")).slice(0, 500));
    throw new UserError(res?.status === 429 ? "Pace's AI is busy. Try again in a minute." : "Pace's AI didn't answer. Try again in a moment.");
  }
  const out = (await res.json()) as Reply;
  const message = out.choices?.[0]?.message;
  if (!message) throw new UserError("Pace's AI didn't answer. Try again in a moment.");
  return { message, text: textOf(message.content), calls: message.tool_calls ?? [], audioSeconds: out.usage?.prompt_audio_seconds ?? 0 };
}

/** For replies asked for as JSON. Anything else comes back empty, never as a crash. */
export async function completeJson(messages: ChatMessage[]) {
  const out = await complete(messages, { json: true });
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(out.text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
  } catch {}
  return { data, audioSeconds: out.audioSeconds };
}
