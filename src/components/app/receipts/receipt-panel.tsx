"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { type ReceiptDraft, saveReceipt, scanReceipt } from "@/app/actions/receipts";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { SidePanel } from "@/components/ui/side-panel";
import { useToast } from "@/components/ui/toast";
import { cents, parseCents } from "@/lib/money";
import { IconAlertCircleFilled, IconPlus, IconX } from "@/lib/icons";

export const COST_KINDS = [
  { value: "materials", label: "Materials" },
  { value: "labour", label: "Labour" },
  { value: "subcontractor", label: "Subcontractors" },
  { value: "permit", label: "Permits" },
  { value: "other", label: "Other" },
];

type Row = { key: number; description: string; qty: string; price: string };
export type PanelMode = { kind: "manual" } | { kind: "scan"; file: File } | { kind: "edit"; draft: ReceiptDraft };

let seq = 0;
const row = (description = "", qty = "1", price = ""): Row => ({ key: ++seq, description, qty, price });
const asDollars = (c: number) => (c ? (c / 100).toFixed(2) : "");
const qtyOf = (s: string) => {
  const n = Number(s.trim());
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Full-height receipt editor: manual entry, a scanned receipt to review, or an existing receipt. */
export function ReceiptPanel({ projectId, mode, onClose }: { projectId: string; mode: PanelMode | null; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [kind, setKind] = useState("materials");
  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<Row[]>([row()]);
  const [tax, setTax] = useState("");
  const [total, setTotal] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [ocrText, setOcrText] = useState<string | undefined>();
  const [scanTotal, setScanTotal] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<string | undefined>();
  const [opened, setOpened] = useState<PanelMode | null>(null);

  function fill(d: Partial<ReceiptDraft>) {
    setKind(d.kind ?? "materials");
    setVendor(d.vendor ?? "");
    setDate(d.purchasedOn ?? "");
    setRows(d.items?.length ? d.items.map((i) => row(i.description, String(i.quantity), asDollars(i.unitCents))) : [row()]);
    setTax(asDollars(d.taxCents ?? 0));
    setTotal(asDollars(d.totalCents ?? 0));
    setNote(d.note ?? "");
  }

  if (mode !== opened) {
    setOpened(mode);
    if (mode) {
      setError(null);
      setScanTotal(null);
      setOcrText(undefined);
      setFile(mode.kind === "scan" ? mode.file : null);
      setId(mode.kind === "edit" ? mode.draft.id : undefined);
      fill(mode.kind === "edit" ? mode.draft : {});
      setScanning(mode.kind === "scan");
    }
  }

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  useEffect(() => {
    if (mode?.kind !== "scan") return;
    let live = true;
    const form = new FormData();
    form.set("projectId", projectId);
    form.set("image", mode.file);
    scanReceipt(form)
      .then((r) => {
        if (!live) return;
        if (!r.ok) return setError(r.error);
        fill(r.data);
        setOcrText(r.data.ocr);
        setScanTotal(r.data.totalCents || null);
      })
      .catch(() => live && setError("We couldn't reach the scanner. Check your connection and try again, or enter it manually."))
      .finally(() => live && setScanning(false));
    return () => {
      live = false;
    };
  }, [mode, projectId]);

  const lines = rows.map((r) => {
    const q = qtyOf(r.qty);
    const p = parseCents(r.price);
    return q !== null && p !== null ? Math.round(q * p) : null;
  });
  const used = rows.filter((r) => r.description.trim() || r.price.trim());
  const subtotal = lines.reduce<number>((a, l) => a + (l ?? 0), 0);
  const taxCents = parseCents(tax) ?? 0;
  const computed = used.length ? subtotal + taxCents : (parseCents(total) ?? 0);
  const mismatch = scanTotal !== null && used.length > 0 && Math.abs(scanTotal - computed) > 1;

  const set = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const title = mode?.kind === "edit" ? "Receipt" : mode?.kind === "scan" ? "Scanned receipt" : "New receipt";

  const draft = useMemo<ReceiptDraft | null>(() => {
    const items = [];
    for (const r of used) {
      const q = qtyOf(r.qty);
      const p = parseCents(r.price);
      if (q === null || p === null) return null;
      items.push({ description: r.description.trim(), quantity: q, unitCents: p });
    }
    return { id, kind: kind as ReceiptDraft["kind"], vendor, purchasedOn: date, items, taxCents, totalCents: computed, note, ocr: ocrText };
  }, [used, id, kind, vendor, date, taxCents, computed, note, ocrText]);

  async function save() {
    setError(null);
    if (!draft) return setError("Each item needs a quantity and a price, like 2 and 14.99.");
    if (draft.items.some((i) => !i.description)) return setError("Give each item a description, or remove it.");
    setSaving(true);
    try {
      const form = new FormData();
      form.set("projectId", projectId);
      form.set("receipt", JSON.stringify(draft));
      if (file && !id) form.set("image", file);
      const r = await saveReceipt(form);
      if (!r.ok) return setError(r.error);
      toast(r.message ?? "Receipt saved");
      onClose();
      router.refresh();
    } catch {
      setError("We couldn't save that. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SidePanel
      open={!!mode}
      onClose={onClose}
      width={560}
      title={title}
      info="Only you see receipts. They never appear on the client link."
      footer={
        <>
          <span className="t-caption muted" style={{ marginRight: "auto" }}>Total <b className="num" style={{ color: "var(--foreground)" }}>{cents(computed, { exact: true })}</b></span>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn--primary" onClick={save} disabled={saving || scanning}>{saving ? "Saving…" : "Save receipt"}</button>
        </>
      }
    >
      <div className="stack receipt-form" style={{ gap: 14 }}>
        {(preview || (id && mode?.kind === "edit" && mode.draft.hasImage)) && (
          <figure className={`receipt-shot${scanning ? " is-scanning" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {file?.type === "application/pdf" ? <div className="receipt-shot__pdf">{file.name}</div> : <img src={preview ?? `/api/receipts/${id}`} alt="Receipt" />}
            {scanning && <figcaption className="text-shimmer">Reading the receipt…</figcaption>}
          </figure>
        )}
        {error && <div className="notice notice--danger" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{error}</span></div>}
        {mismatch && <div className="notice" role="status"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>The receipt says {cents(scanTotal!, { exact: true })}, but the items and tax add up to {cents(computed, { exact: true })}. Check the lines below.</span></div>}

        <fieldset className="stack" style={{ gap: 10 }} disabled={scanning}>
          <div className="field-row">
            <label className="field"><span className="field__label">Vendor</span><input className="input" value={vendor} onChange={(e) => setVendor(e.target.value)} maxLength={80} placeholder="Home Depot" /></label>
            <div className="field"><span className="field__label">Purchased</span><DatePicker value={date} onChange={setDate} aria-label="Purchase date" placeholder="Today" /></div>
          </div>
          <div className="field"><span className="field__label">Type</span><Select value={kind} onChange={setKind} options={COST_KINDS} aria-label="Cost type" /></div>

          <div className="field">
            <span className="field__label">Items</span>
            <div className="receipt-items" role="table" aria-label="Receipt items">
              <div className="receipt-items__head" role="row"><span>Description</span><span>Qty</span><span>Unit price</span><span className="num">Amount</span><span /></div>
              {rows.map((r, i) => (
                <div key={r.key} className="receipt-items__row" role="row">
                  <input className="input" value={r.description} onChange={(e) => set(r.key, { description: e.target.value })} placeholder="2×4 stud, 8 ft" aria-label={`Item ${i + 1} description`} maxLength={160} />
                  <input className="input num" value={r.qty} onChange={(e) => set(r.key, { qty: e.target.value })} inputMode="decimal" aria-label={`Item ${i + 1} quantity`} aria-invalid={r.qty.trim() !== "" && qtyOf(r.qty) === null} />
                  <input className="input num" value={r.price} onChange={(e) => set(r.key, { price: e.target.value })} inputMode="decimal" placeholder="0.00" aria-label={`Item ${i + 1} unit price`} aria-invalid={r.price.trim() !== "" && parseCents(r.price) === null} />
                  <span className="num receipt-items__amt">{lines[i] !== null && (r.price || r.description) ? cents(lines[i]!, { exact: true }) : "—"}</span>
                  <button type="button" className="icon-btn" aria-label={`Remove item ${i + 1}`} onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [row()]))}><IconX className="ti" size={14} aria-hidden /></button>
                </div>
              ))}
              <button type="button" className="btn btn--ghost btn--sm" style={{ justifySelf: "start" }} onClick={() => setRows((rs) => [...rs, row()])}><IconPlus className="ti" size={14} aria-hidden />Add item</button>
            </div>
          </div>

          <div className="receipt-totals">
            <div className="ledger__row"><span>Subtotal</span><b className="num">{used.length ? cents(subtotal, { exact: true }) : "—"}</b></div>
            <label className="ledger__row"><span>Tax</span><input className="input num" style={{ width: 120 }} value={tax} onChange={(e) => setTax(e.target.value)} inputMode="decimal" placeholder="0.00" aria-label="Tax" /></label>
            {used.length === 0 ? (
              <label className="ledger__row"><span>Total</span><input className="input num" style={{ width: 120 }} value={total} onChange={(e) => setTotal(e.target.value)} inputMode="decimal" placeholder="0.00" aria-label="Total" /></label>
            ) : (
              <div className="ledger__total"><span className="t-ui">Total</span><span className="t-heading num" style={{ marginLeft: "auto" }}>{cents(computed, { exact: true })}</span></div>
            )}
          </div>
          <label className="field"><span className="field__label">Note</span><input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} placeholder="Optional, e.g. returned 2 tiles" /></label>
        </fieldset>
      </div>
    </SidePanel>
  );
}
