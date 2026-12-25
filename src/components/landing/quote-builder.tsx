"use client";

import { useState } from "react";
import { blankLine, lineCents, type LineState, sectionCents, type SectionState } from "@/components/app/quote-editor/model";
import { quoteSections } from "@/content/sample-job";
import { IconPlus, IconTrash } from "@/lib/icons";
import { cents } from "@/lib/money";
import { splitPayments, taxOn } from "@/server/totals";

/* The quote editor from the app, on the first three sections of the sample job. Change a quantity or a price and everything below it follows. */
const start = (): SectionState[] =>
  quoteSections.slice(0, 3).map((s, i) => ({
    key: `s${i}`,
    title: s.name,
    icon: "",
    items: s.items.map((it, j) => ({ key: `s${i}l${j}`, description: it.name, quantity: String(it.qty), unit: it.unit, price: it.price.toFixed(2) })),
  }));

export function QuoteBuilder() {
  const [sections, setSections] = useState(start);
  const editSection = (si: number, fn: (s: SectionState) => SectionState) => setSections((all) => all.map((s, i) => (i === si ? fn(s) : s)));
  const setLine = (si: number, li: number, patch: Partial<LineState>) => editSection(si, (s) => ({ ...s, items: s.items.map((l, j) => (j === li ? { ...l, ...patch } : l)) }));

  const subtotal = sections.reduce((a, s) => a + sectionCents(s), 0);
  const tax = taxOn(subtotal, 1300);

  return (
    <div className="real demo" data-reveal>
      <div className="app">
        <div className="client__grid project-grid">
          <div className="stack" style={{ gap: 12 }}>
            {sections.map((s, si) => (
              <section key={s.key} className="card card--stack">
                <div className="qsec__head">
                  <span className="t-ui">{s.title}</span>
                  <span className="spacer" />
                  <span className="num t-ui">{cents(sectionCents(s))}</span>
                </div>
                <div className="qedit qedit--head" aria-hidden>
                  <span>Description</span>
                  <span>Qty</span>
                  <span>Unit</span>
                  <span>Unit price</span>
                  <span>Total</span>
                  <span />
                </div>
                {s.items.map((l, li) => (
                  <div key={l.key} className="qedit">
                    <input className="input" value={l.description} onChange={(e) => setLine(si, li, { description: e.target.value })} placeholder="Line item" aria-label="Description" maxLength={200} />
                    <input className="input num-in" value={l.quantity} onChange={(e) => setLine(si, li, { quantity: e.target.value })} inputMode="decimal" aria-label="Quantity" />
                    <input className="input qedit__unit" value={l.unit} onChange={(e) => setLine(si, li, { unit: e.target.value })} placeholder="ea" aria-label="Unit" maxLength={16} />
                    <input className="input num-in" value={l.price} onChange={(e) => setLine(si, li, { price: e.target.value })} inputMode="decimal" placeholder="0.00" aria-label="Unit price" />
                    <span className="qedit__total">{cents(lineCents(l))}</span>
                    <button type="button" className="icon-btn" aria-label={`Remove ${l.description || "line"}`} onClick={() => editSection(si, (x) => ({ ...x, items: x.items.filter((_, j) => j !== li) }))}>
                      <IconTrash className="ti" size={14} aria-hidden />
                    </button>
                  </div>
                ))}
                <div style={{ padding: "6px 12px 12px" }}>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => editSection(si, (x) => ({ ...x, items: [...x.items, blankLine()] }))}>
                    <IconPlus className="ti" size={14} aria-hidden />
                    Add line
                  </button>
                </div>
              </section>
            ))}
          </div>
          <div className="stack" style={{ gap: 12 }}>
            <div className="card">
              <div className="panel__head">
                <h3>Summary</h3>
              </div>
              <div className="ledger">
                {sections.map((s) => (
                  <div key={s.key} className="ledger__row">
                    <span className="truncate">{s.title}</span>
                    <b>{cents(sectionCents(s))}</b>
                  </div>
                ))}
                <div className="ledger__row">
                  <span>Tax</span>
                  <span className="t-caption muted">13%</span>
                  <b>{cents(tax)}</b>
                </div>
                <div className="ledger__total">
                  <span className="t-ui">Quote total</span>
                  <span className="t-metric">{cents(subtotal + tax)}</span>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="panel__head">
                <h3>Payment schedule</h3>
              </div>
              <div className="ledger">
                {splitPayments(subtotal).map((p) => (
                  <div key={p.label} className="ledger__row">
                    <span>{p.label}</span>
                    <span className="t-caption muted">{Math.round(p.share * 100)}%</span>
                    <b>{cents(p.amountCents)}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
