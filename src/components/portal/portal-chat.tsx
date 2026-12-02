"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sendClientMessage } from "@/app/actions/messages";
import { Thread, type ThreadItem } from "@/components/shared/thread";
import { IconMessageCircleFilled, IconX } from "@/lib/icons";

/** Support-style chat in the top-right corner of the client link. */
export function PortalChat({ token, items, contractorFirst, preview }: { token: string; items: ThreadItem[]; contractorFirst: string; preview: boolean }) {
  const key = `pace-chat-seen:${token}`;
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSeen(Number(window.localStorage.getItem(key) ?? 0));
    if (window.location.hash === "#messages") setOpen(true);
  }, [key]);

  const latest = items.reduce((m, i) => Math.max(m, new Date(i.createdAt).getTime()), 0);
  const unread = seen === null ? 0 : items.filter((i) => i.author === "contractor" && new Date(i.createdAt).getTime() > seen).length;

  const markSeen = useCallback(() => {
    const now = Math.max(latest, Date.now());
    window.localStorage.setItem(key, String(now));
    setSeen(now);
  }, [key, latest]);

  useEffect(() => {
    if (open) markSeen();
  }, [open, latest, markSeen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <>
      <button ref={button} type="button" className="tpill chat-btn" aria-expanded={open} aria-controls="client-chat" onClick={() => setOpen((o) => !o)}>
        <IconMessageCircleFilled className="ti" size={16} aria-hidden />
        <span className="chat-btn__label">Message {contractorFirst}</span>
        {unread > 0 && <span className="chat-btn__badge" aria-label={`${unread} unread`}>{unread}</span>}
      </button>
      {open && (
        <div ref={panel} id="client-chat" className="chat-pop" role="dialog" aria-label={`Messages with ${contractorFirst}`}>
          <div className="chat-pop__head">
            <span className="chat-pop__avatar">{contractorFirst[0]?.toUpperCase()}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="t-ui truncate">{contractorFirst}</div>
              <div className="t-caption muted">Usually replies the same day</div>
            </div>
            <button type="button" className="icon-btn" aria-label="Close chat" onClick={() => setOpen(false)}>
              <IconX className="ti" size={16} aria-hidden />
            </button>
          </div>
          <Thread items={items} me="client" otherName={contractorFirst} send={(b) => sendClientMessage(token, b)} disabled={preview} />
        </div>
      )}
    </>
  );
}
