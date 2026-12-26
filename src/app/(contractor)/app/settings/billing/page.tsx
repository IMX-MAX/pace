import { count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { getDb, schema } from "@/db";
import { starterPlan } from "@/content/pricing";
import { IconFileInvoiceFilled, IconReceipt } from "@/lib/icons";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Billing · Settings", robots: { index: false } };

/** Plan, seats and invoices. Read-only until payments are connected. */
export default async function BillingSettings() {
  const { org, member } = await requireMember();
  const [{ n }] = await getDb().select({ n: count() }).from(schema.members).where(eq(schema.members.organizationId, org.id));
  const plan = starterPlan;
  const seats = 3;
  const owner = member.role === "owner";
  return (
    <>
      <section className="card card--stack">
        <div className="panel__head"><h3>Plan</h3><span className="spacer" /><span className="badge badge--outline">Payments coming soon</span></div>
        <div className="panel__body billing-plan">
          <div>
            <div className="t-heading">{plan.name}</div>
            <div className="t-caption muted">{plan.price.monthly} CAD a month, or {plan.price.annual} CAD a month billed annually</div>
          </div>
          <div className="billing-seats">
            <div className="row t-caption"><span>Seats</span><span className="spacer" /><b className="num">{Number(n)} of {seats}</b></div>
            <div className="bar"><span style={{ width: `${Math.min(100, (Number(n) / seats) * 100)}%` }} /></div>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--primary" disabled title="Available once payments are connected">Change plan</button>
            <button type="button" className="btn btn--outline" disabled title="Available once payments are connected">Switch to annual</button>
          </div>
        </div>
      </section>
      <section className="card card--stack">
        <div className="panel__head"><h3>Payment method</h3></div>
        <div className="panel__body row" style={{ gap: 12 }}>
          <span className="billing-card" aria-hidden><IconReceipt className="ti" size={18} /></span>
          <div style={{ flex: 1 }}>
            <div className="t-ui">No card on file</div>
            <div className="t-caption muted">{owner ? "You'll add a card here once payments are connected." : "Only owners can manage payment."}</div>
          </div>
          <button type="button" className="btn btn--outline btn--sm" disabled>Add card</button>
        </div>
      </section>
      <section className="card card--stack">
        <div className="panel__head"><h3>Invoices</h3></div>
        <div className="panel__body empty-inline">
          <IconFileInvoiceFilled className="ti" size={18} aria-hidden />
          <span className="t-caption muted">Your Pace invoices will be listed here, ready to download for your books.</span>
        </div>
      </section>
    </>
  );
}
