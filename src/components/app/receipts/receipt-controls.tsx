"use client";

import { useRef, useState } from "react";
import { getReceipt } from "@/app/actions/receipts";
import { useContextMenu } from "@/components/ui/context-menu";
import { useToast } from "@/components/ui/toast";
import { IconAlertCircleFilled, IconCamera, IconChevronDown, IconEdit, IconReceipt } from "@/lib/icons";
import { type PanelMode, ReceiptPanel } from "./receipt-panel";

/** "Add cost" button: a menu to enter a receipt by hand or scan a photo of it. */
export function AddReceiptButton({ projectId }: { projectId: string }) {
  const openMenu = useContextMenu();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<PanelMode | null>(null);
  return (
    <>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        aria-haspopup="menu"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          openMenu({ clientX: r.left, clientY: r.bottom + 6 }, [
            { label: "Enter manually", icon: IconEdit, onSelect: () => setMode({ kind: "manual" }) },
            { label: "Scan a receipt", icon: IconCamera, hint: "Photo or PDF", onSelect: () => input.current?.click() },
          ]);
        }}
      >
        <IconReceipt className="ti" size={14} aria-hidden />
        Add cost
        <IconChevronDown className="ti" size={12} aria-hidden />
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) setMode({ kind: "scan", file: f });
        }}
      />
      <ReceiptPanel projectId={projectId} mode={mode} onClose={() => setMode(null)} />
    </>
  );
}

/** Opens a saved receipt in the editor. */
export function OpenReceipt({ projectId, receiptId, children }: { projectId: string; receiptId: string; children: React.ReactNode }) {
  const toast = useToast();
  const [mode, setMode] = useState<PanelMode | null>(null);
  const [loading, setLoading] = useState(false);
  return (
    <>
      <button
        type="button"
        className="srow__open"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          const r = await getReceipt(receiptId).catch(() => null);
          setLoading(false);
          if (!r || !r.ok) return toast(r && !r.ok ? r.error : "Couldn't open that receipt", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
          setMode({ kind: "edit", draft: r.data });
        }}
      >
        {children}
      </button>
      <ReceiptPanel projectId={projectId} mode={mode} onClose={() => setMode(null)} />
    </>
  );
}
