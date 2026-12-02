"use client";

import { IconPrinter, IconRefresh, IconSend } from "@tabler/icons-react";
import { draftBill, sendBill } from "@/app/actions/bill";
import { ActionButton } from "./action-button";

export const DrawBill = ({ projectId, redraw }: { projectId: string; redraw: boolean }) => (
  <ActionButton run={() => draftBill(projectId)} className="tpill" pendingLabel="Drawing up…">
    <IconRefresh className="ti" size={16} aria-hidden />{redraw ? "Redraw from record" : "Draw up final bill"}
  </ActionButton>
);

export const SendBill = ({ projectId, clientFirst }: { projectId: string; clientFirst: string }) => (
  <ActionButton run={() => sendBill(projectId)} className="squish" pendingLabel="Sending…" confirm={{ title: `Send the final bill to ${clientFirst}?`, body: `It locks once sent.`, confirmLabel: "Send bill" }}>
    <IconSend className="ti" size={16} aria-hidden />Send to {clientFirst}
  </ActionButton>
);

export const PrintBill = () => (
  <button type="button" className="tpill" onClick={() => window.print()}>
    <IconPrinter className="ti" size={16} aria-hidden />Print or PDF
  </button>
);
