"use client";

import {
  IconAt,
  IconBell,
  IconCheck,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconEye,
  IconMessageCircleFilled,
  IconMessageQuestion,
  IconTrash,
  IconX,
} from "@/lib/icons";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { dismissNotifications, markNotificationsRead } from "@/app/actions/notifications";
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
  mention: IconAt,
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

  const [gone, setGone] = useState<Set<string> | "all">(() => new Set());
  const visible = gone === "all" ? [] : items.filter((n) => !gone.has(n.id));
  const shownUnread = gone === "all" ? 0 : visible.filter((n) => !n.readAt).length + Math.max(0, unread - items.filter((n) => !n.readAt).length);
  const readAll = () => start(async () => void (await markNotificationsRead()));
  const dismiss = (id: string) => {
    setGone((g) => (g === "all" ? g : new Set(g).add(id)));
    start(async () => void (await dismissNotifications(id)));
  };
  const clearAll = () => {
    setGone("all");
    start(async () => {
      await dismissNotifications();
      setGone(new Set());
    });
  };

  return (
    <div className="bell" ref={root}>
      <button
        ref={btn}
        type="button"
        className="icon-btn bell__btn"
        aria-label={shownUnread ? `Notifications, ${shownUnread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <IconBell className="ti" size={16} aria-hidden />
        {shownUnread > 0 && (
          <span key={shownUnread} className="bell__count">
            {shownUnread > 9 ? "9+" : shownUnread}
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
              {shownUnread > 0 && (
                <button type="button" className="btn btn--ghost btn--xs" onClick={readAll}>
                  <IconCheck className="ti" size={12} aria-hidden />
                  Mark all read
                </button>
              )}
              {visible.length > 0 && (
                <button type="button" className="btn btn--ghost btn--xs" onClick={clearAll}>
                  <IconTrash className="ti" size={12} aria-hidden />
                  Clear all
                </button>
              )}
            </div>
            <div className="bell__list">
              {visible.length === 0 && (
                <p className="bell__empty">
                  When a client opens a quote, approves a change, answers a question or sends a message, it shows up
                  here.
                </p>
              )}
              {visible.map((n) => {
                const Icon = KIND_ICON[n.kind] ?? IconBell;
                return (
                  <div key={n.id} className="bell__row">
                  <Link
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
                  <button
                    type="button"
                    className="icon-btn bell__dismiss"
                    aria-label="Dismiss notification"
                    onClick={() => dismiss(n.id)}
                  >
                    <IconX className="ti" size={14} aria-hidden />
                  </button>
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
