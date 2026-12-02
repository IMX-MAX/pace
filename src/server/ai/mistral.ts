import "server-only";
import { UserError } from "@/server/result";

const API = "https://api.mistral.ai/v1";

function key(): string {
  const k = process.env.MISTRAL_API_KEY;
  if (!k) throw new UserError("Receipt scanning isn't set up yet. Enter this one manually.");
  return k;
}

async function call<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    console.error("[mistral]", path, res.status, await res.text().catch(() => ""));
    throw new UserError(res.status === 429 ? "The scanner is busy. Try again in a minute." : "We couldn't read that receipt. Try a sharper photo or enter it manually.");
  }
  return (await res.json()) as T;
}

/** Mistral OCR: returns the document as Markdown. */
export async function ocr(dataUrl: string, isPdf: boolean): Promise<string> {
  const doc = isPdf ? { type: "document_url", document_url: dataUrl } : { type: "image_url", image_url: dataUrl };
  const out = await call<{ pages?: { markdown?: string }[] }>("/ocr", { model: "mistral-ocr-latest", document: doc });
  return (out.pages ?? []).map((p) => p.markdown ?? "").join("\n\n").trim();
}

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; content: string; tool_call_id: string; name: string };
export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export async function chat(messages: ChatMessage[], opts: { json?: boolean; tools?: unknown[]; model?: string } = {}) {
  const out = await call<{ choices: { message: { content: string | null; tool_calls?: ToolCall[] } }[] }>("/chat/completions", {
    model: opts.model ?? "mistral-small-latest",
    messages,
    temperature: 0.2,
    ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    ...(opts.tools ? { tools: opts.tools, tool_choice: "auto" } : {}),
  });
  return out.choices[0]?.message ?? { content: null };
}
