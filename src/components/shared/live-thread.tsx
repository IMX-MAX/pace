"use client";

import { createRealtimeClient } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { LiveThread as Live, LiveThreadRow } from "@/server/realtime";
import type { ThreadItem } from "./thread";

type Render = (items: ThreadItem[]) => ReactNode;

const toItem = (r: LiveThreadRow): ThreadItem => ({ id: r.id, author: r.author, body: r.body, createdAt: r.created_at, memberName: r.member_name });

/**
 * Streams a job thread over Neon Realtime. Without Realtime, or if the subscription fails,
 * it renders the server's rows, which the page's live refresh keeps current.
 */
export function LiveThread({ live, items, children }: { live: Live | null; items: ThreadItem[]; children: Render }) {
  if (!live) return children(items);
  return <Root url={live.url}><Subscribed live={live} items={items}>{children}</Subscribed></Root>;
}

function Root({ url, children }: { url: string; children: ReactNode }) {
  const [client] = useState(() => createRealtimeClient({ url }));
  return <RealtimeProvider client={client}>{children}</RealtimeProvider>;
}

function Subscribed({ live, items, children }: { live: Live; items: ThreadItem[]; children: Render }) {
  // Server re-renders send a fresh seal for the same query; keep the first and renew through the route.
  const [sealed] = useState(live.sealed);
  const renew = JSON.stringify(live.renew);
  const refreshQuery = useCallback(async () => {
    const res = await fetch("/api/realtime/thread", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: renew });
    if (!res.ok) throw new Error(`Couldn't renew the live thread (${res.status})`);
    return (await res.json()) as Live["sealed"];
  }, [renew]);
  const { data, status } = useLiveQuery(sealed, { refreshQuery });
  const rows = useMemo(() => (data && status !== "error" ? [...data].reverse().map(toItem) : null), [data, status]);
  return children(rows ?? items);
}
