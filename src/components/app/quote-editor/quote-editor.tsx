"use client";

import { IconPicker } from "@/components/ui/icon-picker";
import { IconAlertCircleFilled, IconEye, IconMicrophone, IconPlus, IconSend, IconTrash } from "@/lib/icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { saveQuote, sendQuote } from "@/app/actions/quotes";
import { useToast } from "@/components/ui/toast";
import { cents } from "@/lib/money";
import type { QuoteRecord } from "@/server/queries/project";
import { PAYMENT_SPLIT } from "@/server/totals";
import { TalkOffer, TalkPanel } from "./talk-panel";
import { blankLine, fromRecord, key, lineCents, type LineState, sectionCents, type SectionState, toDraft } from "./model";

type Props = { /** Talking and writing lines go through the model; without it, plain rules. */ ai: boolean; quote: QuoteRecord; projectId: string; clientFirst: string; token: string };
type SaveState = "saved" | "dirty" | "saving" | "error";

const SAVE_LABEL: Record<SaveState, string> = { saved: "Draft saved", dirty: "Editing…", saving: "Saving…", error: "Not saved" };

export function QuoteEditor({ ai, quote, projectId, clientFirst, token }: Props) {
  const [sections, setSections] = useState<SectionState[]>(() => fromRecord(quote));
  const [showUnitPrices, setShowUnitPrices] = useState(quote.showUnitPrices);
  const [allowLinkApproval, setAllowLinkApproval] = useState(quote.allowLinkApproval);
  const [taxPct, setTaxPct] = useState(String(quote.taxRateBps / 100));
  const [save, setSave] = useState<SaveState>("saved");
  const [error, setError] = useState<string | null>(null);
  const [talking, setTalking] = useState(false);
  const stopTalking = useCallback(() => setTalking(false), []);
  const [sending, startSend] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const timer = useRef<number | undefined>(undefined);
  const version = useRef(0);

  const taxRateBps = Math.round((Number(taxPct) || 0) * 100);
  const draft = useCallback(() => toDraft(sections, { taxRateBps, showUnitPrices, allowLinkApproval }), [sections, taxRateBps, showUnitPrices, allowLinkApproval]);

  const subtotal = sections.reduce((a, s) => a + sectionCents(s), 0);
  const tax = Math.round((subtotal * taxRateBps) / 10_000);
  const early = PAYMENT_SPLIT.slice(0, -1).map((p) => Math.round(subtotal * p.share));
  const payments = PAYMENT_SPLIT.map((p, i) => ({ ...p, amount: early[i] ?? subtotal - early.reduce((a, b) => a + b, 0) }));

  const dirty = () => setSave("dirty");
  function edit(fn: (s: SectionState[]) => SectionState[]) {
    setSections(fn);
    dirty();
  }
  const editSection = (si: number, fn: (s: SectionState) => SectionState) => edit((all) => all.map((s, i) => (i === si ? fn(s) : s)));
  const setLine = (si: number, li: number, patch: Partial<LineState>) => editSection(si, (s) => ({ ...s, items: s.items.map((l, j) => (j === li ? { ...l, ...patch } : l)) }));

  /** Lines from "Talk it through" go under the picked section, over any empty rows. */
  function addSpoken(section: string, lines: Omit<LineState, "key">[]) {
    const items = lines.map((l) => ({ ...blankLine(), ...l }));
    edit((all) =>
      all.some((s) => s.key === section)
        ? all.map((s) => (s.key === section ? { ...s, items: [...s.items.filter((l) => l.description.trim() || l.price.trim()), ...items] } : s))
        : [...all, { key: key(), title: `Section ${all.length + 1}`, icon: "", items }],
    );
    toast(`${items.length} ${items.length === 1 ? "line" : "lines"} added to the quote`);
  }

  useEffect(() => {
    if (save !== "dirty") return;
    const v = ++version.current;
    timer.current = window.setTimeout(async () => {
      setSave("saving");
      try {
        const r = await saveQuote(quote.id, draft());
        if (v !== version.current) return;
        setSave(r.ok ? "saved" : "error");
        setError(r.ok ? null : r.error);
      } catch {
        if (v !== version.current) return;
        setSave("error");
        setError("We couldn't save. Check your connection; your changes are still here.");
      }
    }, 900);
    return () => window.clearTimeout(timer.current);
  }, [save, draft, quote.id]);

  useEffect(() => {
    if (save === "saved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  function send() {
    window.clearTimeout(timer.current);
    version.current++;
    startSend(async () => {
      try {
        const r = await sendQuote(quote.id, draft());
        if (!r.ok) {
          setError(r.error);
          return;
        }
        setSave("saved");
        toast(r.data.emailed ? `Quote emailed to ${clientFirst}` : `Quote sent. ${clientFirst} can open it from their link`);
        router.push(`/app/projects/${projectId}`);
      } catch {
        setError("We couldn't send the quote. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="client__grid" style={{ gridTemplateColumns: "minmax(0,1.7fr) minmax(0,1fr)" }}>
      <div className="stack" style={{ gap: 12 }}>
        <TalkOffer onStart={() => setTalking(true)} />
        {sections.map((s, si) => (
          <section key={s.key} className="card card--stack">
            <div className="qsec__head">
              <IconPicker value={s.icon} label={`Icon for ${s.title || "section"}`} onChange={(icon) => editSection(si, (x) => ({ ...x, icon }))} />
              <input className="qsec__title" value={s.title} onChange={(e) => editSection(si, (x) => ({ ...x, title: e.target.value }))} aria-label="Section name" maxLength={80} />
              <span className="num t-ui">{cents(sectionCents(s))}</span>
              <button type="button" className="icon-btn" aria-label={`Remove ${s.title}`} disabled={sections.length === 1} onClick={() => edit((all) => all.filter((_, i) => i !== si))}>
                <IconTrash className="ti" size={14} aria-hidden />
              </button>
            </div>
            <div className="qedit qedit--head"><span>Description</span><span>Qty</span><span>Unit</span><span>Unit price</span><span>Total</span><span /></div>
            {s.items.map((l, li) => (
              <div key={l.key} className="qedit">
                <input className="input" value={l.description} onChange={(e) => setLine(si, li, { description: e.target.value })} placeholder="Line item" aria-label="Description" maxLength={200} />
                <input className="input num-in" value={l.quantity} onChange={(e) => setLine(si, li, { quantity: e.target.value })} inputMode="decimal" aria-label="Quantity" />
                <input className="input qedit__unit" value={l.unit} onChange={(e) => setLine(si, li, { unit: e.target.value })} placeholder="ea" aria-label="Unit" maxLength={16} />
                <input className="input num-in" value={l.price} onChange={(e) => setLine(si, li, { price: e.target.value })} inputMode="decimal" placeholder="0.00" aria-label="Unit price" />
                <span className="qedit__total">{cents(lineCents(l))}</span>
                <button type="button" className="icon-btn" aria-label="Remove line" onClick={() => editSection(si, (x) => ({ ...x, items: x.items.filter((_, j) => j !== li) }))}>
                  <IconTrash className="ti" size={14} aria-hidden />
                </button>
              </div>
            ))}
            <div style={{ padding: "6px 12px 12px" }}>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => editSection(si, (x) => ({ ...x, items: [...x.items, blankLine()] }))}>
                <IconPlus className="ti" size={14} aria-hidden />Add line
              </button>
            </div>
          </section>
        ))}
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="btn btn--outline self-start" onClick={() => edit((all) => [...all, { key: key(), title: `Section ${all.length + 1}`, icon: "", items: [blankLine()] }])}>
          <IconPlus className="ti" size={16} aria-hidden />Add section
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setTalking(true)}>
          <IconMicrophone className="ti" size={16} aria-hidden />Talk it through
        </button>
        </div>
        <TalkPanel open={talking} connected={ai} onClose={stopTalking} sections={sections} onAdd={addSpoken} />
      </div>

      <div className="stack" style={{ gap: 12 }}>
        <div className="card">
          <div className="panel__head">
            <h3>Summary</h3><span className="spacer" />
            <span className="save-state" data-dirty={save !== "saved" ? "" : undefined} aria-live="polite">{SAVE_LABEL[save]}</span>
          </div>
          <div className="ledger">
            {sections.map((s) => <div key={s.key} className="ledger__row"><span className="truncate">{s.title || "Untitled"}</span><b>{cents(sectionCents(s))}</b></div>)}
            <div className="ledger__row">
              <span>Tax</span>
              <span className="row" style={{ gap: 4 }}>
                <input className="input num" style={{ width: 56, height: 26, textAlign: "right" }} value={taxPct} onChange={(e) => { setTaxPct(e.target.value); dirty(); }} aria-label="Tax rate percent" inputMode="decimal" />%
              </span>
              <b>{cents(tax)}</b>
            </div>
            <div className="ledger__total"><span className="t-ui">Quote total</span><span className="t-metric">{cents(subtotal + tax)}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="panel__head"><h3>Payment schedule</h3></div>
          <div className="ledger">
            {payments.map((p) => <div key={p.label} className="ledger__row"><span>{p.label}</span><span className="t-caption muted">{Math.round(p.share * 100)}%</span><b>{cents(p.amount)}</b></div>)}
          </div>
        </div>
        <div className="card card__pad stack" style={{ gap: 10 }}>
          <Toggle label="Show unit prices to client" hint="Otherwise they see section totals only." on={showUnitPrices} set={(v) => { setShowUnitPrices(v); dirty(); }} />
          <Toggle label="Allow approval from the link" hint={`${clientFirst} can approve without an account.`} on={allowLinkApproval} set={(v) => { setAllowLinkApproval(v); dirty(); }} />
        </div>
        {error && <div className="notice" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{error}</span></div>}
        <div className="row" style={{ gap: 8 }}>
          <a className="btn btn--outline" href={`/p/${token}`} target="_blank" rel="noreferrer"><IconEye className="ti" size={16} aria-hidden />Preview</a>
          <button type="button" className="squish" style={{ flex: 1 }} onClick={send} disabled={sending || subtotal <= 0}>
            <IconSend className="ti" size={16} aria-hidden />{sending ? "Sending…" : quote.status === "draft" ? `Send to ${clientFirst}` : "Resend quote"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, hint, on, set }: { label: string; hint: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="srow-set">
      <div className="srow-set__text"><b>{label}</b><span>{hint}</span></div>
      <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} />
    </div>
  );
}
