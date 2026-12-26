import { count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { starterPlan } from "@/content/pricing";
import { APP_TIME_ZONE } from "@/lib/dates";
import { IconCheck } from "@/lib/icons";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Billing and usage · Settings", robots: { index: false } };

const SEATS = 3;
const TICKS = 60;
const SOON = "Available once payments are connected";

const Ticks = ({ share, label }: { share: number; label: string }) => (
  <div className="seat-ticks" role="img" aria-label={label}>
    {Array.from({ length: TICKS }, (_, i) => <i key={i} data-on={i < Math.round(Math.min(1, share) * TICKS) ? "" : undefined} />)}
  </div>
);

/* Nothing counts usage until the assistant and voice are connected (see CONNECTED in content/assistant.ts). */
const AI = [
  { label: "Assistant", used: "0 requests", note: "Questions answered and changes drafted for your approval" },
  { label: "Voice quotes", used: "0 minutes", note: "Walkthroughs turned into quote lines" },
];

/** Plan, seats, AI usage and invoices. Read-only until payments are connected. */
export default async function BillingSettings() {
  const { org, member } = await requireMember();
  const [{ n }] = await getDb().select({ n: count() }).from(schema.members).where(eq(schema.members.organizationId, org.id));
  const plan = starterPlan;
  const used = Number(n);
  const left = Math.max(0, SEATS - used);
  const month = new Intl.DateTimeFormat("en-CA", { month: "long", timeZone: APP_TIME_ZONE }).format(new Date());
  const owner = member.role === "owner";
  return (
    <>
      <section className="card card--stack rise">
        <div className="panel__head">
          <div>
            <h3>Plan</h3>
            <p>Card payments aren&apos;t connected yet, so nothing is being charged.</p>
          </div>
        </div>
        <div className="bill-row">
          <div>
            <div className="bill-big"><b className="num">{plan.price.monthly}</b> CAD a month</div>
            <p>{plan.name} plan, billed monthly</p>
          </div>
          <button type="button" className="btn btn--soft" disabled title={SOON}>Change plan</button>
        </div>
        <div className="bill-row">
          <div>
            <b>Seats</b>
            <p>{used} of {SEATS} used · {left ? `${left} left` : "all taken"}</p>
            <Ticks share={used / SEATS} label={`${used} of ${SEATS} seats used`} />
          </div>
          <Link className="btn btn--soft" href="/app/settings/team">Manage team</Link>
        </div>
        <div className="bill-row">
          <div>
            <b>Pay yearly</b>
            <p>{plan.price.annual} CAD a month, billed once a year. Saves $120.</p>
          </div>
          <button type="button" className="btn btn--soft" disabled title={SOON}>Switch to yearly</button>
        </div>
      </section>

      <section className="card card--stack rise">
        <div className="panel__head">
          <div>
            <h3>AI usage</h3>
            <p>The assistant and voice quotes aren&apos;t connected yet, so nothing counts here for now.</p>
          </div>
        </div>
        <div className="bill-row">
          <div>
            <div className="bill-big"><b className="num">0%</b> used in {month}</div>
            <Ticks share={0} label="No AI usage this month" />
          </div>
          <span className="badge badge--outline">Not connected</span>
        </div>
        {AI.map((a) => (
          <div className="bill-row" key={a.label}>
            <div>
              <b>{a.label}</b>
              <p>{a.note}</p>
            </div>
            <span className="bill-count num">{a.used}</span>
          </div>
        ))}
      </section>

      <section className="card card--stack rise">
        <div className="panel__head">
          <div>
            <h3>Payment</h3>
            <p>{owner ? "How Pace gets paid. Only owners can change this." : "Only owners can manage payment."}</p>
          </div>
        </div>
        <div className="bill-row">
          <div>
            <b>Card</b>
            <p>No card on file</p>
          </div>
          <button type="button" className="btn btn--soft" disabled title={SOON}>Add card</button>
        </div>
        <div className="bill-row">
          <div>
            <b>Invoices</b>
            <p>Your Pace invoices will be listed here, ready to download for your books.</p>
          </div>
        </div>
      </section>

      <section className="card card--stack rise">
        <div className="panel__head">
          <div>
            <h3>What you get</h3>
            <p>Everything is included. There are no add-ons.</p>
          </div>
        </div>
        <ul className="bill-list">
          {plan.features.map((f) => (
            <li key={f}><IconCheck className="ti" size={16} aria-hidden />{f}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
