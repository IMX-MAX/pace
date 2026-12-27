import { and, count, eq, ne } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { starterPlan } from "@/content/pricing";
import { APP_TIME_ZONE } from "@/lib/dates";
import { IconCheck } from "@/lib/icons";
import { aiReady } from "@/server/ai/mistral";
import { loadAiUsage, MONTHLY_AI } from "@/server/ai/usage";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Billing and usage · Settings", robots: { index: false } };

const SEATS = 3;
const TICKS = 60;
const SOON = "Available once payments are connected";

const plural = (n: number, one: string) => `${n.toLocaleString("en-CA")} ${one}${n === 1 ? "" : "s"}`;
const Ticks = ({ share, label }: { share: number; label: string }) => (
  <div className="seat-ticks" role="img" aria-label={label}>
    {Array.from({ length: TICKS }, (_, i) => <i key={i} data-on={i < Math.round(Math.min(1, share) * TICKS) ? "" : undefined} />)}
  </div>
);

/** Plan, seats, AI usage and invoices. Read-only until payments are connected. */
export default async function BillingSettings() {
  const { org, member } = await requireMember();
  const [[{ n }], ai] = await Promise.all([getDb().select({ n: count() }).from(schema.members).where(and(eq(schema.members.organizationId, org.id), ne(schema.members.role, "crew"))), loadAiUsage(org.id)]);
  const connected = aiReady();
  const share = ai.total / MONTHLY_AI;
  const aiRows = [
    { label: "Assistant", used: plural(ai.assistant, "question"), note: "Questions answered and changes drafted for your approval" },
    { label: "Voice quotes", used: plural(ai.voice, "minute"), note: "Walkthroughs turned into quote lines" },
    { label: "Receipt scans", used: plural(ai.receipt, "receipt"), note: "Photos and PDFs read into costs" },
    { label: "Job banners", used: plural(ai.art, "drawing"), note: "The artwork at the top of each job" },
  ];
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
            <p>{used} of {SEATS} used · {left ? `${left} left` : "all taken"}. Crew who only clock in are free.</p>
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
            <p>{connected ? `${MONTHLY_AI.toLocaleString("en-CA")} uses a month are included for the whole workspace. A question, a minute of talking, a receipt or a job banner each count as one.` : "The assistant, voice quotes and receipt scans aren't connected yet, so nothing counts here for now."}</p>
          </div>
        </div>
        <div className="bill-row">
          <div>
            <div className="bill-big"><b className="num">{share > 0 && share < 0.01 ? "<1" : Math.min(100, Math.round(share * 100))}%</b> used in {month}</div>
            <Ticks share={share} label={`${ai.total} of ${MONTHLY_AI} uses this month`} />
          </div>
          {connected ? <span className="bill-count num">{Math.max(0, MONTHLY_AI - ai.total).toLocaleString("en-CA")} left</span> : <span className="badge badge--outline">Not connected</span>}
        </div>
        {aiRows.map((a) => (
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
