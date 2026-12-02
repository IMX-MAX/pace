"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sendClientMessage } from "@/app/actions/messages";
import { LiveThread } from "@/components/shared/live-thread";
import { Thread, type ThreadItem } from "@/components/shared/thread";
import type { LiveThread as Live } from "@/server/realtime";
import { IconMessageCircleFilled, IconX } from "@/lib/icons";

type Props = { token: string; items: ThreadItem[]; contractorFirst: string; preview: boolean };

/** Support-style chat in the top-right corner of the client link, live over Neon Realtime. */
export function PortalChat({ live, items, ...rest }: Props & { live: Live | null }) {
  return <LiveThread live={live} items={items}>{(list) => <Chat items={list} {...rest} />}</LiveThread>;
}

function Chat({ token, items, contractorFirst, preview }: Props) {
  const key = `pace-chat-seen:${token}`;
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // localStorage and the URL hash only exist after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeen(Number(window.localStorage.getItem(key) ?? 0));
    if (window.location.hash === "#messages") setOpen(true);
  }, [key]);

  const latest = items.reduce((m, i) => Math.max(m, new Date(i.createdAt).getTime()), 0);
  const unread = seen === null || open ? 0 : items.filter((i) => i.author === "contractor" && new Date(i.createdAt).getTime() > seen).length;

  const markSeen = useCallback(() => {
    const now = Math.max(latest, Date.now());
    window.localStorage.setItem(key, String(now));
    setSeen(now);
  }, [key, latest]);

  useEffect(() => {
    if (open) window.localStorage.setItem(key, String(Math.max(latest, Date.now())));
  }, [open, latest, key]);

  const close = useCallback(() => {
    markSeen();
    setOpen(false);
  }, [markSeen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) close();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  return (
    <>
      <button ref={button} type="button" className="tpill chat-btn" aria-expanded={open} aria-controls="client-chat" onClick={() => (open ? close() : setOpen(true))}>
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
            <button type="button" className="icon-btn" aria-label="Close chat" onClick={close}>
              <IconX className="ti" size={16} aria-hidden />
            </button>
          </div>
          <Thread items={items} me="client" otherName={contractorFirst} send={(b) => sendClientMessage(token, b)} disabled={preview} />
        </div>
      )}
    </>
  );
}
