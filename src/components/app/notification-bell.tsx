"use client";

import {
  IconBell,
  IconCheck,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconEye,
  IconMessageCircleFilled,
  IconMessageQuestion,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { markNotificationsRead } from "@/app/actions/notifications";
import { useAnchor } from "@/lib/use-anchor";

export type BellItem = {
  id: string;
  kind: string;
  title: string;
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
};

const KIND_ICON: Record<string, typeof IconBell> = {
  quote_approved: IconCircleCheckFilled,
  change_approved: IconCircleCheckFilled,
  change_declined: IconCircleXFilled,
  decision_answered: IconMessageQuestion,
  quote_viewed: IconEye,
  message: IconMessageCircleFilled,
};

function ago(d: Date) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

const subscribe = () => () => {};

/** The back-office bell: what clients did on their links, newest first. */
export function NotificationBell({ items, unread }: { items: BellItem[]; unread: number }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pos = useAnchor(btn, open, 340);
  const menu = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) =>
      !root.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const readAll = () => start(async () => void (await markNotificationsRead()));

  return (
    <div className="bell" ref={root}>
      <button
        ref={btn}
        type="button"
        className="icon-btn bell__btn"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <IconBell className="ti" size={16} aria-hidden />
        {unread > 0 && (
          <span key={unread} className="bell__count">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {mounted &&
        createPortal(
          <div
            ref={menu}
            className="menu bell__menu"
            style={pos}
            data-open={open ? "" : undefined}
            role="dialog"
            aria-label="Notifications"
          >
            <div className="bell__head">
              <span className="t-ui">Notifications</span>
              <span className="spacer" />
              {unread > 0 && (
                <button type="button" className="btn btn--ghost btn--xs" onClick={readAll}>
                  <IconCheck className="ti" size={12} aria-hidden />
                  Mark all read
                </button>
              )}
            </div>
            <div className="bell__list">
              {items.length === 0 && (
                <p className="bell__empty">
                  When a client opens a quote, approves a change, answers a question or sends a message, it shows up
                  here.
                </p>
              )}
              {items.map((n) => {
                const Icon = KIND_ICON[n.kind] ?? IconBell;
                return (
                  <Link
                    key={n.id}
                    href={n.href ?? "/app"}
                    className="bell__item"
                    data-unread={n.readAt ? undefined : ""}
                    data-kind={n.kind}
                    onClick={() => {
                      setOpen(false);
                      if (!n.readAt) start(async () => void (await markNotificationsRead(n.id)));
                    }}
                  >
                    <Icon className="ti" size={16} aria-hidden />
                    <span className="bell__text">{n.title}</span>
                    <span className="bell__ago">{ago(n.createdAt)}</span>
                  </Link>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
