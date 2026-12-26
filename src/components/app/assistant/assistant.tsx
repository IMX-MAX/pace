"use client";

import { usePathname } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import { type AssistantMessage, CONNECTED, example, reply, SUGGESTIONS } from "@/content/assistant";
import { IconArrowRight, IconArrowUp, IconBulb, IconHomeFilled, IconLayoutDashboardFilled, IconLockFilled, IconPlus, IconX } from "@/lib/icons";
import { ProposalCard } from "./proposal-card";

let seq = 0;

/** The assistant's button and panel. It lives in the app frame, so a chat survives moving between pages. */
export function Assistant({ jobs }: { jobs: { id: string; label: string }[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [text, setText] = useState("");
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
  }, [messages]);

  function say(what: string) {
    const said = what.trim();
    if (!said) return;
    setMessages((m) => [...m, { id: ++seq, from: "you", text: said }, reply(++seq)]);
    setText("");
  }

  const settle = (mid: number, settled: "approved" | "declined") => setMessages((m) => m.map((x) => (x.id === mid ? { ...x, settled } : x)));

  function submit(e: FormEvent) {
    e.preventDefault();
    say(text);
  }

  return (
    <>
      <button ref={button} type="button" className="asst-btn" aria-expanded={open} aria-controls="assistant" data-open={open ? "" : undefined} onClick={() => setOpen(true)}>
        <DitherScene scene="orb" cell={1} />
        <span>Assistant</span>
      </button>
      <section id="assistant" className="asst" role="dialog" aria-label="Assistant" data-open={open ? "" : undefined} inert={!open}>
        <header className="asst__head">
          <button type="button" className="icon-btn" aria-label="New chat" disabled={!messages.length} onClick={() => (setMessages([]), input.current?.focus())}>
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
                <button key={s} type="button" className="asst__sug" onClick={() => say(s)}>
                  <IconArrowRight className="ti" size={17} aria-hidden />
                  {s}
                </button>
              ))}
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="asst__msg" data-from={m.from}>
                <p>{m.text}</p>
                {m.proposal && <ProposalCard proposal={m.proposal} settled={m.settled} onSettle={(s) => settle(m.id, s)} />}
              </div>
            ))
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
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), say(text))}
          />
          <div className="asst__foot">
            <span className="asst__rule">
              <IconLockFilled className="ti" size={12} aria-hidden />
              {CONNECTED ? "Asks before it changes anything" : "Preview, not connected yet"}
            </span>
            <button type="submit" className="asst__send" aria-label="Send" disabled={!text.trim()}>
              <IconArrowUp className="ti" size={16} aria-hidden />
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
