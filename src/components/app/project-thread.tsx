"use client";

import { useCallback } from "react";
import { markThreadRead, sendContractorMessage } from "@/app/actions/messages";
import { LiveThread } from "@/components/shared/live-thread";
import { Thread, type ThreadItem } from "@/components/shared/thread";
import type { LiveThread as Live } from "@/server/realtime";

export function ProjectThread({ projectId, items, clientFirst, live, unread }: { unread: boolean; projectId: string; items: ThreadItem[]; clientFirst: string; live: Live | null }) {
  const onOpen = useCallback(() => void (unread && markThreadRead(projectId)), [projectId, unread]);
  return (
    <LiveThread live={live} items={items}>
      {(list) => <Thread items={list} me="contractor" otherName={clientFirst} send={(b) => sendContractorMessage(projectId, b)} onOpen={onOpen} />}
    </LiveThread>
  );
}
