"use client";

import { sendClientMessage } from "@/app/actions/messages";
import { Thread, type ThreadItem } from "@/components/shared/thread";

export function PortalThread({ token, items, contractorFirst, preview }: { token: string; items: ThreadItem[]; contractorFirst: string; preview: boolean }) {
  return <Thread items={items} me="client" otherName={contractorFirst} send={(b) => sendClientMessage(token, b)} disabled={preview} />;
}
