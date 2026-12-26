import { EmptyArt } from "@/components/art/empty-art";
import { IconAlertTriangleFilled, IconCircleCheckFilled, IconCircleXFilled, IconReceipt } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DrawBill, SendBill } from "@/components/app/bill-actions";
import { RecordPaymentDialog } from "@/components/app/project-dialogs";
import { Paper } from "@/components/paper/paper";
import { paperDoc } from "@/components/paper/paper-doc";
import { PaperLink } from "@/components/paper/print-button";
import { PageLead } from "@/components/app/job/job-hero";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import { loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Final bill", robots: { index: false } };

const STATUS = { draft: ["badge badge--outline", "Draft"], sent: ["badge badge--wait", "Sent"], paid: ["badge badge--good", "Paid"] } as const;

export default async function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org, member }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  const r = await loadSharedRecord(id);
  if (!r) notFound();
  const { project, client, quote, totals, invoice } = r;
  const first = client?.name.split(" ")[0] ?? "the client";
  const approved = quote?.status === "approved";

  const sectionNo = new Map(quote?.sections.map((s, i) => [s.id, i + 1]));
  const changeById = new Map(r.changes.map((c) => [c.id, c]));
  const billed = invoice?.lines.reduce((a, l) => a + l.amountCents, 0) ?? 0;
  const tax = invoice ? Math.round((billed * invoice.taxRateBps) / 10_000) : 0;
  const paid = r.payments.reduce((a, p) => a + p.amountCents, 0);
  const unpaid = r.progressInvoices.filter((i) => i.status === "sent");
  const matches = invoice && billed === totals.agreed;
  const trail = [
    ...(quote?.approvedAt ? [{ at: quote.approvedAt, text: `Quote ${quote.number} approved`, amount: totals.base }] : []),
    ...totals.approved.map((c) => ({ at: c.decidedAt!, text: `CO-${c.number} approved · ${c.title}`, amount: c.amountCents })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  // Printing from the browser menu gives the same paper as the button.
  const paper = paperDoc(r, org, "bill", { client: false });

  return (
    <>
      <Topbar
        actions={
          <>
            {invoice && <PaperLink href={`/app/projects/${id}/print/bill`} label="Print or PDF" />}
            {approved && (!invoice || invoice.status === "draft") && <DrawBill projectId={id} redraw={Boolean(invoice)} />}
          </>
        }
      >
        <Link className="tpill" href={`/app/projects/${id}`} style={{ textDecoration: "none" }}><IconReceipt className="ti" size={16} aria-hidden />{project.name}</Link>
      </Topbar>
      <Page lead={<PageLead scene="street" title={`Final bill${invoice ? ` ${invoice.number}` : ""}`} sub={[client?.name, project.address].filter(Boolean).join(" · ")} info="Every line traces to the quote or an approved change.">{invoice && <span className={STATUS[invoice.status][0]}>{STATUS[invoice.status][1]}</span>}</PageLead>}>
        {!approved ? (
          <div className="card empty">
            <EmptyArt scene="street" />
            <div className="t-heading">The bill comes from the approved quote</div>
            <p>Once {first} approves the quote, Pace draws up the final bill from it and every approved change.</p>
            <Link className="btn btn--outline" href={`/app/projects/${id}`}>Back to the job</Link>
          </div>
        ) : !invoice ? (
          <div className="card empty">
            <EmptyArt scene="street" />
            <div className="t-heading">Ready when you are</div>
            <p>Pace will add one line per quote section and one per approved change, then check it against the agreed total of {cents(totals.agreed)}.</p>
            <DrawBill projectId={id} redraw={false} />
          </div>
        ) : (
          <div className="client__grid" style={{ gridTemplateColumns: "minmax(0,1.7fr) minmax(0,1fr)" }}>
            <section className="card card--stack bill-print">
              <div className="bline bline--sum"><span>Description</span><span>Source</span><span>Amount</span></div>
              {invoice.lines.map((l) => {
                const co = l.changeOrderId ? changeById.get(l.changeOrderId) : null;
                return (
                  <div key={l.id} className="bline">
                    <span className="truncate">{l.description}</span>
                    <span><span className="source">{co ? `CO-${co.number} · ${fmtStampDay(co.decidedAt)}` : l.quoteSectionId ? `Quote §${sectionNo.get(l.quoteSectionId) ?? "?"}` : "Manual"}</span></span>
                    <span>{cents(l.amountCents, { sign: Boolean(co) && l.amountCents < 0 })}</span>
                  </div>
                );
              })}
              <div className="bline bline--sum"><span>Subtotal</span><span /><span>{cents(billed)}</span></div>
              {invoice.taxRateBps > 0 && (
                <div className="bline">
                  <span>Tax ({invoice.taxRateBps / 100}%)</span>
                  <span className="t-caption muted">{org.taxNumber ? `GST/HST ${org.taxNumber}` : ["owner", "admin"].includes(member.role) && <Link href="/app/settings/company">Add GST/HST number</Link>}</span>
                  <span>{cents(tax)}</span>
                </div>
              )}
              <div className="bline bline--sum"><span className="t-ui">Total</span><span /><span className="t-heading">{cents(billed + tax)}</span></div>
              {r.payments.map((p) => (
                <div key={p.id} className="bline"><span className="muted">{p.label}</span><span className="t-caption muted">{fmtDay(p.receivedOn)}</span><span>−{cents(p.amountCents)}</span></div>
              ))}
              <div className="bline bline--sum bline--due"><span className="t-ui">Balance due</span><span /><span className="t-metric">{cents(Math.max(0, billed + tax - paid))}</span></div>
            </section>

            <div className="stack" style={{ gap: 12 }}>
              <div className="card">
                <div className="panel__head"><h3>Reconciliation</h3></div>
                <div className="ledger">
                  <div className="ledger__row"><span>Original quote</span><b>{cents(totals.base)}</b></div>
                  <div className="ledger__row"><span>Approved changes ({totals.approved.length})</span><b>{cents(totals.extras, { sign: true })}</b></div>
                  <div className="ledger__total"><span className="t-ui">Agreed total</span><span className="t-metric">{cents(totals.agreed)}</span></div>
                </div>
                <div className="panel__body stack" style={{ gap: 8 }}>
                  {matches ? (
                    <div className="notice notice--good"><IconCircleCheckFilled className="ti" size={16} aria-hidden /><span>Matches the agreed total {first} sees.</span></div>
                  ) : (
                    <div className="notice"><IconCircleXFilled className="ti" size={16} aria-hidden /><span>The bill is {cents(billed - totals.agreed, { sign: true })} off the agreed total. Redraw it from the record.</span></div>
                  )}
                  {totals.pending.map((c) => (
                    <div key={c.id} className="notice notice--wait"><IconAlertTriangleFilled className="ti" size={16} aria-hidden /><span>CO-{c.number} ({cents(c.amountCents, { sign: true })}) is still awaiting approval and isn&apos;t on this bill.</span></div>
                  ))}
                  {invoice.status === "draft" && unpaid.length > 0 && <div className="notice"><IconAlertTriangleFilled className="ti" size={16} aria-hidden /><span>{unpaid.map((i) => i.number).join(", ")} {unpaid.length === 1 ? "is" : "are"} still unpaid. Sending this bill moves that money into the balance due.</span></div>}
                  {invoice.status === "draft" && <SendBill projectId={id} clientFirst={first} />}
                  {invoice.sentAt && <span className="t-caption muted">Sent {fmtStampDay(invoice.sentAt)}</span>}
                </div>
              </div>
              <div className="card">
                <div className="panel__head"><h3>Payments</h3><span className="spacer" /><RecordPaymentDialog projectId={id} /></div>
                <div className="ledger">
                  {r.payments.length === 0 && <div className="ledger__row"><span className="muted">No payments recorded yet</span></div>}
                  {r.payments.map((p) => <div key={p.id} className="ledger__row"><span>{p.label}</span><span className="t-caption muted">{fmtDay(p.receivedOn)}</span><b>{cents(p.amountCents)}</b></div>)}
                  <div className="ledger__total"><span className="t-ui">Received</span><span className="t-heading num" style={{ marginLeft: "auto" }}>{cents(paid)}</span></div>
                </div>
              </div>
              <div className="card">
                <div className="panel__head" style={{ paddingBottom: 4 }}><h3>How we got here</h3></div>
                <div className="history">
                  {trail.map((t) => (
                    <div key={t.text} className="history__row" style={{ gridTemplateColumns: "64px minmax(0,1fr) auto" }}>
                      <span className="t-caption muted">{fmtStampDay(t.at)}</span>
                      <span className="truncate">{t.text}</span>
                      <b className="num">{cents(t.amount, { sign: t.text.startsWith("CO") })}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        {paper && <div className="print-only"><Paper doc={paper} org={org} r={r} /></div>}
      </Page>
    </>
  );
}
