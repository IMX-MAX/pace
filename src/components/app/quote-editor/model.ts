import type { QuoteDraft } from "@/app/actions/quotes";
import { parseCents } from "@/lib/money";
import type { QuoteRecord } from "@/server/queries/project";

export type LineState = { key: string; description: string; quantity: string; unit: string; price: string };
export type SectionState = { key: string; title: string; icon: string; items: LineState[] };

let seq = 0;
export const key = () => `k${++seq}`;
export const blankLine = (): LineState => ({ key: key(), description: "", quantity: "1", unit: "", price: "" });

export function fromRecord(q: QuoteRecord): SectionState[] {
  return q.sections.map((s) => ({
    key: key(),
    title: s.title,
    icon: s.icon ?? "",
    items: s.items.map((i) => ({ key: key(), description: i.description, quantity: String(Number(i.quantity)), unit: i.unit ?? "", price: (i.unitPriceCents / 100).toFixed(2) })),
  }));
}

export const qty = (l: LineState) => (Number.isFinite(Number(l.quantity)) ? Number(l.quantity) : 0);
export const price = (l: LineState) => parseCents(l.price || "0") ?? 0;
export const lineCents = (l: LineState) => Math.round(qty(l) * price(l));
export const sectionCents = (s: SectionState) => s.items.reduce((a, l) => a + lineCents(l), 0);

/** Blank lines are dropped so a half-typed row never blocks saving. */
export function toDraft(sections: SectionState[], opts: Omit<QuoteDraft, "sections">): QuoteDraft {
  return {
    ...opts,
    sections: sections.map((s) => ({
      title: s.title,
    icon: s.icon ?? "",
      items: s.items
        .filter((l) => l.description.trim() || l.price.trim())
        .map((l) => ({ description: l.description, quantity: qty(l), unit: l.unit, unitPriceCents: price(l) })),
    })),
  };
}
