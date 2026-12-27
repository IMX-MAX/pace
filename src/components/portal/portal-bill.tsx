import { IconReceipt } from "@/lib/icons";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import { PaperLink } from "@/components/paper/print-button";
import type { SharedRecord } from "@/server/queries/project";

/** The final bill as the client sees it once it's sent: each line traced to the quote or an approved change. */
export function PortalBill({ invoice, payments, token, taxNumber }: { taxNumber: string | null; token: string; invoice: NonNullable<SharedRecord["invoice"]>; payments: SharedRecord["payments"] }) {
  const subtotal = invoice.lines.reduce((a, l) => a + l.amountCents, 0);
  const tax = Math.round((subtotal * invoice.taxRateBps) / 10000);
  const total = subtotal + tax;
  const paid = payments.reduce((a, p) => a + p.amountCents, 0);
  const due = Math.max(0, total - paid);
  return (
    <section id="bill" className="card card--stack rise portal-bill">
      <div className="panel__head" style={{ paddingBottom: 8 }}>
        <IconReceipt className="ti" size={18} aria-hidden />
        <h3>Final bill {invoice.number}</h3>
        <span className="spacer" />
        <span className={`badge ${invoice.status === "paid" || due === 0 ? "badge--good" : "badge--wait"}`}>{invoice.status === "paid" || due === 0 ? "Paid in full" : `${cents(due)} due`}</span>
        <PaperLink icon href={`/p/${token}/print/bill`} label="Open the final bill as a PDF" />
      </div>
      <div className="t-caption muted" style={{ padding: "8px 16px 10px" }}>
        Sent {fmtStampDay(invoice.sentAt)}
        {invoice.issuedOn ? ` · issued ${fmtDay(invoice.issuedOn)}` : ""}. Every line comes from the quote you approved or a change you approved.
      </div>
      {invoice.lines.map((l) => (
        <div key={l.id} className="bill-line">
          <span>{l.description}</span>
          <span className="t-caption muted">{l.changeOrderId ? "Approved change" : l.quoteSectionId ? "Original quote" : ""}</span>
          <span className="num">{cents(l.amountCents)}</span>
        </div>
      ))}
      <div className="bill-line bill-line--sum"><span>Subtotal</span><span /><span className="num">{cents(subtotal)}</span></div>
      {tax > 0 && <div className="bill-line bill-line--sum"><span style={{ gridColumn: "1 / span 2" }}>Tax ({(invoice.taxRateBps / 100).toFixed(2).replace(/\.?0+$/, "")}%){taxNumber && <span className="t-caption muted" style={{ display: "block" }}>GST/HST {taxNumber}</span>}</span><span className="num">{cents(tax)}</span></div>}
      <div className="bill-line bill-line--total"><span>Total</span><span /><span className="num">{cents(total)}</span></div>
      {payments.map((p) => (
        <div key={p.id} className="bill-line bill-line--sum"><span>{p.label}</span><span className="t-caption muted">{fmtDay(p.receivedOn)}</span><span className="num">−{cents(p.amountCents)}</span></div>
      ))}
      <div className="bill-line bill-line--total"><span>Balance due</span><span /><span className="num">{cents(due)}</span></div>
    </section>
  );
}
