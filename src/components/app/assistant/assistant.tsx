"use client";

import { usePathname } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import { type AssistantMessage, type AssistantReply, type AssistantTurn, example, NOT_CONNECTED, SUGGESTIONS } from "@/content/assistant";
import { IconArrowRight, IconArrowUp, IconBulb, IconHomeFilled, IconLayoutDashboardFilled, IconLockFilled, IconPlus, IconX } from "@/lib/icons";
import { Markdown } from "@/components/ui/markdown";
import type { ActionResult } from "@/server/result";
import { ProposalCard } from "./proposal-card";

let seq = 0;

/** What was said so far, with what became of each card, so "do the other one" makes sense. */
const turnsOf = (messages: AssistantMessage[]): AssistantTurn[] =>
  messages
    .filter((m) => !m.failed)
    .map((m) => ({
      from: m.from,
      text: [m.text, ...(m.proposals ?? []).filter((p) => !p.example).map((p) => `[Card: ${p.title} for ${p.job}. ${p.lines.map((l) => `${l.label}: ${l.to}`).join(", ")}. ${m.settled?.[p.id] === "approved" ? "They approved it and it's done." : m.settled?.[p.id] === "declined" ? "They declined it." : "Still waiting for approval."}]`)].join("\n"),
    }));

/** The assistant's button and panel. It lives in the app frame, so a chat survives moving between pages. */
export function Assistant({ jobs, connected }: { jobs: { id: string; label: string }[]; connected: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const chat = useRef(0);
  const [dropped, setDropped] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const feed = useRef<HTMLDivElement>(null);

  const id = path.match(/^\/app\/projects\/([^/]+)/)?.[1];
  const job = jobs.find((j) => j.id === id);
  const about = job && dropped !== job.id ? job : null;

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => input.current?.focus(), 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function say(what: string) {
    const said = what.trim();
    if (!said || busy) return;
    const now: AssistantMessage[] = [...messages, { id: ++seq, from: "you", text: said }];
    setMessages(now);
    setText("");
    if (!connected) return setMessages([...now, { id: ++seq, from: "pace", text: NOT_CONNECTED }]);
    const mine = chat.current;
    setBusy(true);
    let r: ActionResult<AssistantReply>;
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ turns: turnsOf(now).slice(-16), jobId: about?.id ?? null }) });
      r = (await res.json()) as ActionResult<AssistantReply>;
    } catch {
      r = { ok: false, error: "We couldn't reach Pace. Check your connection and try again." };
    }
    // A new chat was started while this one was thinking.
    if (mine !== chat.current) return;
    setBusy(false);
    setMessages((m) => [...m, r.ok ? { id: ++seq, from: "pace", text: r.data.text, proposals: r.data.proposals } : { id: ++seq, from: "pace", text: r.error, failed: true }]);
  }

  function fresh() {
    chat.current++;
    setBusy(false);
    setMessages([]);
    input.current?.focus();
  }

  const settle = (mid: number, pid: string, how: "approved" | "declined") => setMessages((m) => m.map((x) => (x.id === mid ? { ...x, settled: { ...x.settled, [pid]: how } } : x)));

  function submit(e: FormEvent) {
    e.preventDefault();
    void say(text);
  }

  return (
    <>
      <button ref={button} type="button" className="asst-btn" aria-expanded={open} aria-controls="assistant" data-open={open ? "" : undefined} onClick={() => setOpen(true)}>
        <DitherScene scene="orb" cell={1} />
        <span>Assistant</span>
      </button>
      <section id="assistant" className="asst" role="dialog" aria-label="Assistant" data-open={open ? "" : undefined} inert={!open}>
        <header className="asst__head">
          <button type="button" className="icon-btn" aria-label="New chat" disabled={!messages.length} onClick={fresh}>
            <IconPlus className="ti" size={16} aria-hidden />
          </button>
          <b className="truncate">{messages.find((m) => m.from === "you")?.text ?? "New chat"}</b>
          <button type="button" className="icon-btn" aria-label="Close assistant" onClick={() => (setOpen(false), button.current?.focus())}>
            <IconX className="ti" size={16} aria-hidden />
          </button>
        </header>
        <div ref={feed} className="asst__feed" aria-live="polite">
          {messages.length === 0 ? (
            <div className="asst__start">
              <h3>Suggestions</h3>
              <button type="button" className="asst__sug asst__sug--lead" onClick={() => setMessages([{ id: ++seq, from: "you", text: "How can you help me?" }, example(++seq, about?.label ?? "Example job")])}>
                <IconBulb className="ti" size={17} aria-hidden />
                How can you help me?
              </button>
              {(about ? SUGGESTIONS.job : SUGGESTIONS.all).map((s) => (
                <button key={s} type="button" className="asst__sug" onClick={() => void say(s)}>
                  <IconArrowRight className="ti" size={17} aria-hidden />
                  {s}
                </button>
              ))}
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="asst__msg" data-from={m.from}>
                {m.from === "pace" ? <Markdown text={m.text} /> : <p>{m.text}</p>}
                {m.proposals?.map((p) => <ProposalCard key={p.id} proposal={p} settled={m.settled?.[p.id]} onSettle={(s) => settle(m.id, p.id, s)} />)}
              </div>
            ))
          )}
          {busy && (
            <div className="asst__wait" role="status">
              <DitherScene scene="orb" cell={1} />
              Reading {about ? "this job" : "your jobs"}…
            </div>
          )}
        </div>
        <form className="asst__box" onSubmit={submit}>
          <span className="asst__about">
            {about ? <IconHomeFilled className="ti" size={14} aria-hidden /> : <IconLayoutDashboardFilled className="ti" size={14} aria-hidden />}
            <span className="truncate">{about?.label ?? "All jobs"}</span>
            {about && (
              <button type="button" className="icon-btn" aria-label={`Ask about all jobs, not ${about.label}`} onClick={() => setDropped(about.id)}>
                <IconX className="ti" size={12} aria-hidden />
              </button>
            )}
          </span>
          <textarea
            ref={input}
            rows={2}
            value={text}
            maxLength={2000}
            aria-label="Message the assistant"
            placeholder="Ask, or say what to change"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), void say(text))}
          />
          <div className="asst__foot">
            <span className="asst__rule">
              <IconLockFilled className="ti" size={12} aria-hidden />
              {connected ? "Asks before it changes anything" : "Preview, not connected yet"}
            </span>
            <button type="submit" className="asst__send" aria-label="Send" disabled={busy || !text.trim()}>
              <IconArrowUp className="ti" size={16} aria-hidden />
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
