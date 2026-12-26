"use client";

import Link from "next/link";
import { useState } from "react";
import { type Billing, clientPlan, enterprisePlan, starterPlan } from "@/content/pricing";

/* Three cards: what a client pays, what a crew pays, and the plan you talk to us about.
   `light` is drawn on the server and passed in. */
export function PricingTiers({ light }: { light: React.ReactNode }) {
  const [billing, setBilling] = useState<Billing>("annual");

  return (
    <div className="tiers">
      <div className="toggle tiers__toggle" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
          Monthly
        </button>
        <button type="button" aria-pressed={billing === "annual"} onClick={() => setBilling("annual")}>
          Annual, save $120
        </button>
      </div>
      <div className="tiers__row">
        <Tier plan={clientPlan} price="$0" note="Free forever">
          <Link className="action action--quiet" href="/p/demo">
            See a client link
          </Link>
        </Tier>
        <Tier plan={starterPlan} price={starterPlan.price[billing]} unit="CAD a month" note={starterPlan.note[billing]} tone="signal" light={light}>
          <Link className="action" href="/sign-up">
            Start a project
          </Link>
        </Tier>
        <Tier plan={enterprisePlan} price="Custom" note="Priced for your team and workflow" tone="ink">
          <Link className="action action--quiet" href="/demo">
            Book a demo
          </Link>
        </Tier>
      </div>
    </div>
  );
}

type TierProps = {
  plan: { name: string; audience: string; features: string[] };
  price: string;
  unit?: string;
  note: string;
  tone?: "signal" | "ink";
  light?: React.ReactNode;
  children: React.ReactNode;
};

function Tier({ plan, price, unit, note, tone, light, children }: TierProps) {
  return (
    <section className="tier" data-tone={tone} aria-label={plan.name}>
      <header className="tier__top">
        {light}
        <h3>{plan.name}</h3>
        <p className="tier__price">
          <b>{price}</b>
          {unit ? <span>{unit}</span> : null}
        </p>
        <p className="tier__note">{note}</p>
      </header>
      <p className="tier__for">{plan.audience}</p>
      <ul className="tier__features">
        {plan.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {children}
    </section>
  );
}
