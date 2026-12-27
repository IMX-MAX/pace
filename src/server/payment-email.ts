import "server-only";
import { addDays, fmtDayLong, todayString } from "@/lib/dates";
import { cents } from "@/lib/money";
import { loadSharedRecord } from "./queries/project";
import { tellClientAfter } from "./tell-client";
import { taxOn } from "./totals";

/** Tells the client their money arrived. Older payments being caught up in the books stay quiet. */
export function thankForPayment(projectId: string, payment: { id: string; label: string; amountCents: number; receivedOn: string }) {
  if (payment.receivedOn < addDays(todayString(), -14)) return;
  tellClientAfter(projectId, "payment_received", async () => {
    const r = await loadSharedRecord(projectId);
    if (!r) return null;
    const bill = r.invoice && r.invoice.status !== "draft" ? r.invoice : null;
    const work = bill ? bill.lines.reduce((a, l) => a + l.amountCents, 0) : r.totals.agreed;
    const total = work + taxOn(work, bill?.taxRateBps ?? r.quote?.taxRateBps ?? 0);
    const paid = r.payments.reduce((a, p) => a + p.amountCents, 0);
    return {
      amount: cents(payment.amountCents),
      title: payment.label,
      details: { paidOn: fmtDayLong(payment.receivedOn), paidTotal: cents(paid), balance: total ? cents(Math.max(0, total - paid)) : "" },
      key: `paid:${payment.id}`,
    };
  });
}
