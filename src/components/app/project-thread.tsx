"use client";

import { useCallback } from "react";
import { markThreadRead, sendContractorMessage } from "@/app/actions/messages";
import { Thread, type ThreadItem } from "@/components/shared/thread";

export function ProjectThread({ projectId, items, clientFirst }: { projectId: string; items: ThreadItem[]; clientFirst: string }) {
  const onOpen = useCallback(() => void markThreadRead(projectId), [projectId]);
  return <Thread items={items} me="contractor" otherName={clientFirst} send={(b) => sendContractorMessage(projectId, b)} onOpen={onOpen} />;
}
