"use client";

import { IconAlertCircleFilled, IconArrowUp, IconMessageCircle } from "@/lib/icons";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/server/result";

export type ThreadItem = { id: string; author: "contractor" | "client"; body: string; createdAt: Date | string; memberName: string | null };

type ThreadProps = {
  items: ThreadItem[];
  me: "contractor" | "client";
  send: (body: string) => Promise<ActionResult>;
  otherName: string;
  disabled?: boolean;
  placeholder?: string;
  onOpen?: () => void;
};

const time = (d: Date | string) => new Date(d).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** The shared message thread for one job, used by both the back office and the client link. */
export function Thread({ items, me, send, otherName, disabled, placeholder, onOpen }: ThreadProps) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const [list, addOptimistic] = useOptimistic(items, (all, next: ThreadItem) => [...all, next]);
  const scroller = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => {
    onOpen?.();
  }, [onOpen]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [list.length]);

  function submit() {
    const text = body.trim();
    if (!text || pending) return;
    setBody("");
    start(async () => {
      addOptimistic({ id: `tmp-${Date.now()}`, author: me, body: text, createdAt: new Date(), memberName: null });
      try {
        const r = await send(text);
        if (!r.ok) {
          setBody(text);
          toast(r.error, <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
        }
      } catch {
        setBody(text);
        toast("We couldn't send that. Check your connection and try again.", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
      }
    });
  }

  return (
    <div className="thread">
      <div className="thread__list" ref={scroller}>
        {list.length === 0 && (
          <div className="thread__empty">
            <span className="thread__empty-icon"><IconMessageCircle className="ti" size={20} aria-hidden /></span>
            <b>No messages yet</b>
            <span>Questions and updates about this job go here, so you both keep the same history.</span>
          </div>
        )}
        {list.map((m, i) => {
          const mine = m.author === me;
          const prev = list[i - 1];
          const grouped = prev && prev.author === m.author;
          return (
            <div key={m.id} className="bubble-row rise" data-mine={mine ? "" : undefined} data-grouped={grouped ? "" : undefined}>
              {!grouped && <span className="bubble__who">{mine ? "You" : m.author === "client" ? otherName : (m.memberName ?? otherName)} · {time(m.createdAt)}</span>}
              <div className="bubble" data-pending={m.id.startsWith("tmp-") ? "" : undefined}>{m.body}</div>
            </div>
          );
        })}
      </div>
      <form className="thread__composer" onSubmit={(e) => (e.preventDefault(), submit())}>
        <textarea
          className="thread__input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), submit())}
          placeholder={disabled ? "Messaging is off in preview" : (placeholder ?? `Message ${otherName}…`)}
          rows={1}
          maxLength={2000}
          disabled={disabled}
          aria-label="Message"
        />
        <button type="submit" className="send" disabled={disabled || pending || !body.trim()} aria-label="Send message">
          <IconArrowUp className="ti" size={18} stroke={2.25} aria-hidden />
        </button>
      </form>
    </div>
  );
}
